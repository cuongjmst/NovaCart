import { test, expect } from '@playwright/test'

test.describe('NovaCart Menswear E2E', () => {
  test('Storefront homepage, category filter, search, product detail & auth pages with zero console/500 errors', async ({ page }) => {
    const consoleErrors = []
    const pageErrors = []
    const serverErrors = []

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    page.on('pageerror', (err) => {
      pageErrors.push(err.message)
    })
    page.on('response', (res) => {
      if (res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`)
      }
    })

    // 1. Homepage storefront loads real API data (port 5174 -> proxy 8081)
    await page.goto('/')
    await expect(page).toHaveTitle(/NovaCart/i)
    await expect(page.getByText('NOVACART').first()).toBeVisible()
    await expect(page.getByText('Không kết nối được tới máy chủ API')).toHaveCount(0)

    const categoryCards = page.getByTestId('category-card')
    await expect(categoryCards.first()).toBeVisible()
    expect(await categoryCards.count()).toBeGreaterThanOrEqual(4)

    const productCards = page.getByTestId('product-card')
    await expect(productCards.first()).toBeVisible()
    expect(await productCards.count()).toBeGreaterThanOrEqual(8)

    // 2. Category filter loads products from backend category tree API
    await categoryCards.first().click()
    await expect(page).toHaveURL(/\/category\//)
    const filteredSection = page.getByTestId('filtered-catalog')
    await expect(filteredSection).toBeVisible()
    await expect(filteredSection.getByTestId('product-card').first()).toBeVisible()
    expect(await filteredSection.getByTestId('product-card').count()).toBeGreaterThan(0)

    // 3. Search filter calls /api/home/products/search and displays matches
    const searchInput = page.getByPlaceholder('Tìm sản phẩm...')
    await searchInput.fill('Áo')
    await searchInput.press('Enter')
    await expect(page).toHaveURL(/\/search\?keyword=/)
    await expect(filteredSection).toContainText('Kết quả tìm kiếm')
    await expect(filteredSection.getByTestId('product-card').first()).toBeVisible()

    // 4. Product detail page displays details, variants & reviews section
    await filteredSection.getByTestId('product-card').first().click()
    await expect(page).toHaveURL(/\/products\/\d+/)
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.getByText('Kích thước')).toBeVisible()
    await expect(page.getByText('Màu sắc')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Thêm vào giỏ hàng' })).toBeVisible()
    await expect(page.getByText('Đánh giá sản phẩm')).toBeVisible()

    // 5. Auth pages (/login and /register) render & invalid login returns clean 401 message (not 500)
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible()
    await page.locator('input[type="text"]').fill('admin')
    await page.locator('input[type="password"]').fill('wrong_pass_e2e')
    await page.getByRole('button', { name: 'Đăng nhập' }).click()
    await expect(page.getByText(/không đúng|thất bại/i)).toBeVisible()

    await page.goto('/register')
    await expect(page.getByRole('heading', { name: 'Tạo tài khoản' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Đăng ký' })).toBeVisible()

    // Verify zero JS errors and zero HTTP 500s across entire journey
    // Note: expected 401 from wrong-password login test may log a browser resource message, filter only unexpected errors
    const unexpectedConsoleErrors = consoleErrors.filter(
      (msg) => !msg.includes('status of 401') && !msg.includes('Unauthorized'),
    )
    expect(unexpectedConsoleErrors, `Unexpected console errors: ${unexpectedConsoleErrors.join('; ')}`).toEqual([])
    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('; ')}`).toEqual([])
    expect(serverErrors, `HTTP 5xx errors: ${serverErrors.join('; ')}`).toEqual([])
  })
})
