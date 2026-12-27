import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { DetailLayout, ItemCard, ItemSection, ProductPageShell, TextDetails } from "@/components/product-parts"
import { StructureVisual } from "@/components/structure-visual"
import { getCatalog, getProduct } from "@/lib/catalog"
import { pageMetadata } from "@/lib/site"

type Props = { params: Promise<{ slug: string }> }

export const revalidate = 300

export async function generateStaticParams() {
  return (await getCatalog()).products.map((product) => ({ slug: product.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug)
  if (!product) return {}
  const title = product.casNo ? `${product.name} (CAS ${product.casNo})` : product.name
  const facts = [
    product.casNo && `CAS ${product.casNo}`,
    product.molecularFormula && `formula ${product.molecularFormula}`,
    product.impurities.length > 0 && `${product.impurities.length} impurity reference standards`,
  ].filter(Boolean)
  const description = `${product.name} from ChemPlus Pharma${facts.length ? `: ${facts.join(", ")}` : ""}. Request a quote.`
  return pageMetadata(title, description, `/products/${product.id}`)
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).slug)
  if (!product) notFound()

  return (
    <ProductPageShell
      title={product.name}
      description={product.description}
      trail={[{ href: "/products", label: "Products" }]}
    >
      <DetailLayout
        item={product}
        structure={
          <StructureVisual
            name={product.name}
            formula={product.molecularFormula}
            weight={product.molecularWeight}
            sequenceSources={[product.iupacName, product.synonym]}
            image={product.structureImage}
          />
        }
      >
        <TextDetails item={product} />
      </DetailLayout>

      {product.impurities.length > 0 && (
        <ItemSection
          title={`${product.name} EP Impurities`}
          subtitle="High-quality reference standards for pharmaceutical testing and quality control"
        >
          {product.impurities.map((item) => (
            <ItemCard key={item.id} item={item} href={`/products/${product.id}/${item.id}`} />
          ))}
        </ItemSection>
      )}

      {product.related.length > 0 && (
        <ItemSection title="Related Products" subtitle={`Other ${product.name}-related products`}>
          {product.related.map((item) => (
            <ItemCard key={item.id} id={`related-${item.id}`} item={item} />
          ))}
        </ItemSection>
      )}
    </ProductPageShell>
  )
}
