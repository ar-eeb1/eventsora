'use client'

import axios from 'axios'
import ProductBox from '@/components/application/Shop/ProductBox'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'

const ShopCategoryProducts = ({ categorySlug, categoryName }) => {
  const searchParams = useSearchParams()
  const query = new URLSearchParams({ category: categorySlug })
  const subcategory = searchParams.get('subcategory')
  const minPrice = searchParams.get('minPrice')
  const maxPrice = searchParams.get('maxPrice')
  if (subcategory) query.set('subcategory', subcategory)
  if (minPrice) query.set('minPrice', minPrice)
  if (maxPrice) query.set('maxPrice', maxPrice)
  const queryString = query.toString()
  const { data, isPending, error } = useQuery({
    queryKey: ['shop-products', queryString],
    queryFn: async () => {
      const { data: response } = await axios.get(`/api/website/shop-products?${queryString}`)
      if (!response?.success) {
        throw new Error(response?.message || 'Products could not be loaded.')
      }
      return response
    },
  })
  const products = data?.data || []
  const getVariantGroups = (variants = []) => {
    const groups = new Map()
    for (const variant of variants) {
      const key = variant.name || variant._id
      const group = groups.get(key) || []
      group.push(variant)
      groups.set(key, group)
    }

    return [...groups.values()].map((group) => {
      const availableVariants = group.filter((variant) => (
        variant.stockType === 'made_to_order' || variant.stockQuantity > 0
      ))
      const candidates = availableVariants.length ? availableVariants : group
      return [...candidates].sort((a, b) => a.price - b.price)[0]
    })
  }
  const productCards = products.flatMap((product) => (
    product.variants?.length
      ? getVariantGroups(product.variants).map((variant) => ({ product, variant }))
      : [{ product, variant: null }]
  ))

  if (isPending) {
    return <p className='py-16 text-center text-gray-500'>Loading products...</p>
  }
  if (error && !data) {
    return <p role='alert' className='py-16 text-center text-red-700'>Products could not be loaded.</p>
  }
  if (!data) {
    return <p className='py-16 text-center text-gray-500'>Loading products...</p>
  }
  if (!products.length) {
    return <p className='py-16 text-center text-gray-600'>No approved products in this category yet.</p>
  }

  return (
    <>
      {error && (
        <p role='alert' className='mb-4 text-sm text-red-700'>
          Products could not be refreshed. Showing previously loaded products.
        </p>
      )}
      <div className='grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
        {productCards.map(({ product, variant }) => (
          <ProductBox
            key={`${product._id}-${variant?._id || 'product'}`}
            product={product}
            variant={variant}
            categoryName={categoryName}
            categorySlug={categorySlug}
          />
        ))}
      </div>
    </>
  )
}

export default ShopCategoryProducts