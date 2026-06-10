export default defineEventHandler((event) => {
  return sendRedirect(event, '/images/placeholder-product.svg', 302)
})
