import { apiClient } from './apiClient'

export interface CategoryDto {
  categoryId: number
  categoryName: string
  slug: string
}

export interface ProductSummaryDto {
  productId: number
  productName: string
  slug: string
  price: number
  salePrice: number | null
  thumbnailUrl: string | null
  categoryName: string | null
  brandName: string | null
}

export interface ProductVariantDto {
  variantId: number
  size: string
  color: string
  stockQuantity: number
}

export interface ProductDetailDto {
  productId: number
  productName: string
  slug: string
  description: string | null
  price: number
  salePrice: number | null
  material: string | null
  categoryName: string | null
  brandName: string | null
  imageUrls: string[]
  variants: ProductVariantDto[]
  averageRating: number
  reviewCount: number
}

export interface PageResponse<T> {
  content: T[]
  currentPage: number
  totalPages: number
  totalElements: number
  last: boolean
}

export async function getCategoriesApi(): Promise<CategoryDto[]> {
  const { data } = await apiClient.get<CategoryDto[]>('/home/categories')
  return data
}

export async function getNewestProductsApi(page = 0, size = 8): Promise<PageResponse<ProductSummaryDto>> {
  const { data } = await apiClient.get<PageResponse<ProductSummaryDto>>('/home/products/newest', {
    params: { page, size },
  })
  return data
}

export async function getOnSaleProductsApi(page = 0, size = 4): Promise<PageResponse<ProductSummaryDto>> {
  const { data } = await apiClient.get<PageResponse<ProductSummaryDto>>('/home/products/sale', {
    params: { page, size },
  })
  return data
}

export async function getProductsByCategoryApi(
  categoryId: number,
  page = 0,
  size = 12,
): Promise<PageResponse<ProductSummaryDto>> {
  const { data } = await apiClient.get<PageResponse<ProductSummaryDto>>(
    `/home/products/category/${categoryId}`,
    { params: { page, size } },
  )
  return data
}

export async function searchProductsApi(
  keyword: string,
  page = 0,
  size = 12,
): Promise<PageResponse<ProductSummaryDto>> {
  const { data } = await apiClient.get<PageResponse<ProductSummaryDto>>('/home/products/search', {
    params: { keyword, page, size },
  })
  return data
}

export async function getProductDetailApi(productId: number): Promise<ProductDetailDto> {
  const { data } = await apiClient.get<ProductDetailDto>(`/home/products/${productId}`)
  return data
}

// ================== REVIEWS (Sprint 4) ==================

export interface ReviewDto {
  reviewId: number
  username: string
  rating: number
  comment: string | null
  createdAt: string
}

export async function getProductReviewsApi(productId: number, page = 0, size = 10) {
  const { data } = await apiClient.get<PageResponse<ReviewDto>>(
    `/home/products/${productId}/reviews`,
    { params: { page, size } },
  )
  return data
}

export async function createReviewApi(productId: number, rating: number, comment: string) {
  const { data } = await apiClient.post<ReviewDto>(`/reviews/products/${productId}`, { rating, comment })
  return data
}
