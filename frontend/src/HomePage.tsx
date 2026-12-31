import { useEffect, useState, useCallback, type FormEvent } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { getMyCartApi } from "./api/cartApi";
import {
  getCategoriesApi,
  getNewestProductsApi,
  getOnSaleProductsApi,
  getProductsByCategoryApi,
  searchProductsApi,
  type CategoryDto,
  type ProductSummaryDto,
} from "./api/productApi";
import { useAuth } from "./contexts/AuthContext";

const formatVND = (n: number | null | undefined): string =>
  n == null
    ? ""
    : new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
      }).format(n);

interface HomeData {
  categories: CategoryDto[];
  newest: ProductSummaryDto[];
  sale: ProductSummaryDto[];
  loading: boolean;
  apiError: boolean;
}

function useHomeData(): HomeData {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [newest, setNewest] = useState<ProductSummaryDto[]>([]);
  const [sale, setSale] = useState<ProductSummaryDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [cat, newP, saleP] = await Promise.all([
          getCategoriesApi(),
          getNewestProductsApi(0, 8),
          getOnSaleProductsApi(0, 4),
        ]);

        if (!cancelled) {
          setCategories(cat);
          setNewest(newP.content);
          setSale(saleP.content);
          setApiError(false);
        }
      } catch {
        if (!cancelled) setApiError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { categories, newest, sale, loading, apiError };
}

function TapeNumber({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-stone-900 text-xs font-semibold tracking-wide">
      {String(n).padStart(2, "0")}
    </span>
  );
}

function ProductCard({ product }: { product: ProductSummaryDto }) {
  const onSale = product.salePrice != null;
  return (
    <Link to={`/products/${product.productId}`} className="group block" data-testid="product-card">
      <div className="relative aspect-3/4 bg-stone-200 overflow-hidden">
        {product.thumbnailUrl ? (
          <img
            src={product.thumbnailUrl}
            alt={product.productName}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-400 text-sm">
            Chưa có ảnh
          </div>
        )}
        {onSale && (
          <span className="absolute top-3 left-3 bg-orange-700 text-stone-50 text-[11px] font-semibold tracking-wide px-2 py-1">
            SALE
          </span>
        )}
      </div>
      <div className="pt-3 pb-1">
        <p className="text-[11px] uppercase tracking-widest text-stone-500 mb-1">
          {product.brandName || product.categoryName}
        </p>
        <h3 className="text-sm font-medium text-stone-900 leading-snug line-clamp-2">
          {product.productName}
        </h3>
        <div className="mt-1.5 flex items-baseline gap-2">
          {onSale ? (
            <>
              <span className="text-sm font-semibold text-orange-700">
                {formatVND(product.salePrice)}
              </span>
              <span className="text-xs text-stone-400 line-through">
                {formatVND(product.price)}
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold text-stone-900">
              {formatVND(product.price)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function SectionHeading({
  index,
  eyebrow,
  title,
}: {
  index: number;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="flex items-center gap-4 mb-8">
      <TapeNumber n={index} />
      <div>
        <p className="text-[11px] uppercase tracking-[0.25em] text-stone-500">
          {eyebrow}
        </p>
        <h2 className="text-2xl md:text-3xl font-semibold text-stone-900 tracking-tight">
          {title}
        </h2>
      </div>
      <div className="flex-1 h-px bg-stone-300 ml-2" />
    </div>
  );
}

function TopBar() {
  return (
    <div className="bg-stone-900 text-stone-300 text-xs">
      <div className="max-w-7xl mx-auto px-6 py-2 flex items-center justify-between">
        <span>Miễn phí vận chuyển cho đơn từ 500.000đ</span>
        <span className="hidden sm:inline">Hotline: 1900 0000</span>
      </div>
    </div>
  );
}

function Header({
  categories,
  initialKeyword,
  activeSlug,
  onSearch,
}: {
  categories: CategoryDto[];
  initialKeyword: string;
  activeSlug?: string;
  onSearch: (keyword: string) => void;
}) {
  const [keyword, setKeyword] = useState<string>(initialKeyword);
  const [cartCount, setCartCount] = useState(0);
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    setKeyword(initialKeyword);
  }, [initialKeyword]);

  useEffect(() => {
    if (!isAuthenticated) {
      setCartCount(0);
      return;
    }

    getMyCartApi()
      .then((cart) => setCartCount(cart.totalQuantity))
      .catch(() => setCartCount(0));
  }, [isAuthenticated]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSearch(keyword);
  }

  return (
    <header className="bg-stone-50 border-b border-stone-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-stone-900">
              NOVACART
            </span>
            <span className="hidden sm:block text-[10px] tracking-[0.3em] text-stone-500 self-end pb-1">
              MENSWEAR
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-stone-700">
            {categories.slice(0, 6).map((c) => (
              <Link
                key={c.categoryId}
                to={`/category/${c.slug}`}
                className={`transition-colors ${
                  activeSlug === c.slug
                    ? "text-orange-700 font-semibold"
                    : "hover:text-orange-700"
                }`}
              >
                {c.categoryName}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <form
              onSubmit={handleSubmit}
              className="hidden md:flex items-center border border-stone-300 px-3 h-10 w-56"
            >
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm sản phẩm..."
                aria-label="Tìm sản phẩm"
                className="w-full bg-transparent outline-none text-sm text-stone-800 placeholder-stone-400"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="text-stone-500 hover:text-stone-900"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            </form>

            {user?.roles.includes("ADMIN") && (
              <Link
                to="/admin"
                className="text-xs font-semibold uppercase tracking-wider text-orange-700 hover:underline"
              >
                Quản trị
              </Link>
            )}

            <button
              aria-label="Tài khoản"
              onClick={() => navigate(isAuthenticated ? "/account" : "/login")}
              className="text-stone-700 hover:text-stone-900"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4 4-7 8-7s8 3 8 7" />
              </svg>
            </button>
            <button
              aria-label="Giỏ hàng"
              onClick={() => navigate(isAuthenticated ? "/cart" : "/login")}
              className="relative text-stone-700 hover:text-stone-900"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d="M6 7h12l-1 13H7L6 7z" />
                <path d="M9 7a3 3 0 0 1 6 0" />
              </svg>
              {isAuthenticated && cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-orange-700 text-white text-[10px] leading-none rounded-full w-4 h-4 flex items-center justify-center">
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

function Hero({ featuredImage }: { featuredImage?: string | null }) {
  return (
    <section className="bg-stone-900 text-stone-50">
      <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-10 items-center py-16 md:py-24">
        <div>
          <p className="text-[11px] tracking-[0.3em] text-orange-400 mb-4">
            BỘ SƯU TẬP MỚI
          </p>
          <h1 className="text-4xl md:text-6xl font-bold leading-[1.05] tracking-tight mb-6">
            May đo
            <br />
            phong cách
            <br />
            của riêng bạn.
          </h1>
          <p className="text-stone-400 text-sm md:text-base max-w-md mb-8">
            Trang phục nam tối giản, chất liệu bền và form dáng chuẩn — từ áo sơ
            mi công sở đến streetwear hằng ngày.
          </p>
          <div className="flex gap-3">
            <a
              href="#newest"
              className="bg-orange-700 hover:bg-orange-600 transition-colors text-stone-50 text-sm font-semibold px-6 py-3"
            >
              Mua ngay
            </a>
            <a
              href="#categories"
              className="border border-stone-600 hover:border-stone-400 transition-colors text-sm font-semibold px-6 py-3"
            >
              Xem danh mục
            </a>
          </div>
        </div>

        <div className="relative aspect-4/5 bg-stone-800 flex items-center justify-center overflow-hidden">
          {featuredImage ? (
            <img
              src={featuredImage}
              alt="Bộ sưu tập thời trang nam NovaCart"
              className="w-full h-full object-cover opacity-90"
            />
          ) : (
            <>
              <div className="absolute inset-0 flex flex-col justify-between p-6 text-stone-500 text-[10px] tracking-widest">
                <span>S</span>
                <span>M</span>
                <span>L</span>
                <span>XL</span>
              </div>
              <span className="text-stone-500 text-sm">NovaCart Menswear</span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function CategoryStrip({
  categories,
  activeCategoryId,
  onSelect,
}: {
  categories: CategoryDto[];
  activeCategoryId?: number;
  onSelect: (category: CategoryDto) => void;
}) {
  return (
    <section id="categories" className="bg-stone-50 py-16">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading
          index={1}
          eyebrow="Bắt đầu từ đây"
          title="Loại quần áo"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories.map((c) => {
            const isSelected = activeCategoryId === c.categoryId;
            return (
              <button
                key={c.categoryId}
                onClick={() => onSelect(c)}
                data-testid="category-card"
                className={`group border transition-colors px-4 py-8 text-left ${
                  isSelected
                    ? "border-stone-900 bg-stone-900 text-stone-50"
                    : "border-stone-300 hover:border-stone-900 bg-white"
                }`}
              >
                <p
                  className={`text-sm font-semibold mb-1 ${
                    isSelected ? "text-stone-50" : "text-stone-900"
                  }`}
                >
                  {c.categoryName}
                </p>
                <span
                  className={`text-xs inline-flex items-center gap-1 ${
                    isSelected
                      ? "text-orange-400"
                      : "text-stone-500 group-hover:text-orange-700"
                  }`}
                >
                  Xem ngay
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FilteredCatalog({
  title,
  subtitle,
  products,
  totalElements,
  loading,
  onClear,
}: {
  title: string;
  subtitle: string;
  products: ProductSummaryDto[];
  totalElements: number;
  loading: boolean;
  onClear: () => void;
}) {
  return (
    <section
      id="catalog-results"
      data-testid="filtered-catalog"
      className="py-12 bg-white border-b border-stone-200"
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-orange-700 mb-1">
              {subtitle}
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-stone-900 tracking-tight">
              {title}
              {!loading && (
                <span className="ml-2 text-base font-normal text-stone-500">
                  ({totalElements} sản phẩm)
                </span>
              )}
            </h2>
          </div>
          <button
            onClick={onClear}
            className="border border-stone-300 hover:border-stone-900 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Xem tất cả
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-stone-500 py-8">Đang tải danh sách sản phẩm...</p>
        ) : products.length === 0 ? (
          <div className="border border-stone-200 p-10 text-center text-stone-500 text-sm">
            Không tìm thấy sản phẩm phù hợp.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
            {products.map((p) => (
              <ProductCard key={p.productId} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function NewestProducts({ products }: { products: ProductSummaryDto[] }) {
  return (
    <section id="newest" className="py-16 border-t border-stone-200">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading
          index={2}
          eyebrow="Vừa lên kệ"
          title="Sản phẩm mới nhất"
        />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          {products.map((p) => (
            <ProductCard key={p.productId} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

function SaleBanner({ products }: { products: ProductSummaryDto[] }) {
  if (!products || products.length === 0) return null;
  return (
    <section className="py-16 bg-stone-900 text-stone-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center gap-4 mb-8">
          <TapeNumber n={3} />
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-orange-400">
              Số lượng có hạn
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">
              Đang giảm giá
            </h2>
          </div>
          <div className="flex-1 h-px bg-stone-700 ml-2" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          {products.map((p) => (
            <div
              key={p.productId}
              className="[&_h3]:text-stone-50 [&_p]:text-stone-400"
            >
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Newsletter() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  }

  return (
    <section className="py-16 bg-stone-50 border-t border-stone-200">
      <div className="mx-auto px-6 text-center max-w-xl">
        <h2 className="text-2xl font-semibold text-stone-900 mb-2">
          Nhận ưu đãi sớm nhất
        </h2>
        <p className="text-sm text-stone-500 mb-6">
          Đăng ký email để nhận thông tin bộ sưu tập mới và mã giảm giá.
        </p>
        {subscribed ? (
          <p className="text-sm text-green-700 font-medium">
            Cảm ơn bạn đã đăng ký nhận tin ưu đãi từ NovaCart!
          </p>
        ) : (
          <form
            onSubmit={handleSubscribe}
            className="flex max-w-md mx-auto border border-stone-300"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@cuaban.com"
              className="flex-1 px-4 py-3 text-sm outline-none bg-transparent text-stone-800 placeholder-stone-400"
            />
            <button
              type="submit"
              className="bg-stone-900 text-stone-50 text-sm font-semibold px-6"
            >
              Đăng ký
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-stone-900 text-stone-400 py-12">
      <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-8 text-sm">
        <div>
          <p className="text-stone-50 font-bold text-lg mb-3">NOVACART</p>
          <p>Thời trang nam tối giản, chất liệu bền cho mọi ngày.</p>
        </div>
        <div>
          <p className="text-stone-200 font-semibold mb-3">Hỗ trợ</p>
          <ul className="space-y-2">
            <li>Hướng dẫn chọn size</li>
            <li>Chính sách đổi trả</li>
            <li>Vận chuyển</li>
          </ul>
        </div>
        <div>
          <p className="text-stone-200 font-semibold mb-3">Về chúng tôi</p>
          <ul className="space-y-2">
            <li>Câu chuyện thương hiệu</li>
            <li>Cửa hàng</li>
            <li>Tuyển dụng</li>
          </ul>
        </div>
        <div>
          <p className="text-stone-200 font-semibold mb-3">Liên hệ</p>
          <p>1900 0000</p>
          <p>support@menswear.com</p>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-6 mt-10 pt-6 border-t border-stone-800 text-xs">
        © {new Date().getFullYear()} NovaCart Menswear.
      </div>
    </footer>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const searchKeyword = (searchParams.get("keyword") ?? "").trim();

  const { categories, newest, sale, loading, apiError } = useHomeData();

  const activeCategory = slug
    ? categories.find((c) => c.slug === slug)
    : undefined;

  const [filteredProducts, setFilteredProducts] = useState<ProductSummaryDto[]>([]);
  const [filteredTotal, setFilteredTotal] = useState<number>(0);
  const [filterLoading, setFilterLoading] = useState<boolean>(false);

  const isFiltered = Boolean(searchKeyword || slug);

  useEffect(() => {
    let cancelled = false;

    async function loadFiltered() {
      if (searchKeyword) {
        setFilterLoading(true);
        try {
          const res = await searchProductsApi(searchKeyword, 0, 12);
          if (!cancelled) {
            setFilteredProducts(res.content);
            setFilteredTotal(res.totalElements);
          }
        } catch {
          if (!cancelled) {
            setFilteredProducts([]);
            setFilteredTotal(0);
          }
        } finally {
          if (!cancelled) setFilterLoading(false);
        }
        return;
      }

      if (slug && activeCategory) {
        setFilterLoading(true);
        try {
          const res = await getProductsByCategoryApi(activeCategory.categoryId, 0, 12);
          if (!cancelled) {
            setFilteredProducts(res.content);
            setFilteredTotal(res.totalElements);
          }
        } catch {
          if (!cancelled) {
            setFilteredProducts([]);
            setFilteredTotal(0);
          }
        } finally {
          if (!cancelled) setFilterLoading(false);
        }
      }
    }

    loadFiltered();
    return () => {
      cancelled = true;
    };
  }, [searchKeyword, slug, activeCategory]);

  const handleSearch = useCallback(
    (keyword: string) => {
      const trimmed = keyword.trim();
      if (!trimmed) {
        navigate("/");
        return;
      }
      navigate(`/search?keyword=${encodeURIComponent(trimmed)}`);
    },
    [navigate],
  );

  const handleSelectCategory = useCallback(
    (category: CategoryDto) => {
      navigate(`/category/${category.slug}`);
    },
    [navigate],
  );

  const handleClearFilter = useCallback(() => {
    navigate("/");
  }, [navigate]);

  const featuredImage = newest[0]?.thumbnailUrl ?? null;

  return (
    <div className="min-h-screen bg-stone-50 font-sans">
      {apiError && !loading && (
        <div className="bg-orange-100 text-orange-800 text-xs text-center py-2 px-4">
          Không kết nối được tới máy chủ API NovaCart. Vui lòng kiểm tra backend trên cổng 8081.
        </div>
      )}
      <TopBar />
      <Header
        categories={categories}
        initialKeyword={searchKeyword}
        activeSlug={slug}
        onSearch={handleSearch}
      />

      {isFiltered ? (
        <FilteredCatalog
          title={
            searchKeyword
              ? `Kết quả tìm kiếm: "${searchKeyword}"`
              : activeCategory
                ? activeCategory.categoryName
                : "Danh mục sản phẩm"
          }
          subtitle={searchKeyword ? "Tìm kiếm sản phẩm" : "Danh mục"}
          products={filteredProducts}
          totalElements={filteredTotal}
          loading={filterLoading || (Boolean(slug) && loading)}
          onClear={handleClearFilter}
        />
      ) : (
        <Hero featuredImage={featuredImage} />
      )}

      <CategoryStrip
        categories={categories}
        activeCategoryId={activeCategory?.categoryId}
        onSelect={handleSelectCategory}
      />
      <NewestProducts products={newest} />
      <SaleBanner products={sale} />
      <Newsletter />
      <Footer />
    </div>
  );
}
