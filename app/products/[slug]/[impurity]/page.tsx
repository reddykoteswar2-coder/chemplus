import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { DetailLayout, ItemCard, ItemSection, ProductPageShell, TextDetails } from "@/components/product-parts"
import { StructureVisual } from "@/components/structure-visual"
import { getCatalog, getImpurity } from "@/lib/catalog"
import { pageMetadata } from "@/lib/site"

type Props = { params: Promise<{ slug: string; impurity: string }> }

export const revalidate = 300

export async function generateStaticParams() {
  return (await getCatalog()).products.flatMap((product) =>
    product.impurities.map((item) => ({ slug: product.id, impurity: item.id })),
  )
}

async function load({ params }: Props) {
  const { slug, impurity } = await params
  return getImpurity(slug, impurity)
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await load(props)
  if (!found) return {}
  const { product, impurity } = found
  const title = `${impurity.name} | ${product.name} impurity`
  const facts = [
    impurity.casNo && `CAS ${impurity.casNo}`,
    impurity.molecularFormula && `formula ${impurity.molecularFormula}`,
    impurity.molecularWeight && `molecular weight ${impurity.molecularWeight}`,
  ].filter(Boolean)
  const description = `${impurity.name}, a ${product.name} impurity reference standard from ChemPlus Pharma${
    facts.length ? `: ${facts.join(", ")}` : ""
  }. Request a quote.`
  return pageMetadata(title, description, `/products/${product.id}/${impurity.id}`)
}

export default async function ImpurityPage(props: Props) {
  const found = await load(props)
  if (!found) notFound()
  const { product, impurity } = found
  const others = product.impurities.filter((item) => item.id !== impurity.id).slice(0, 3)

  return (
    <ProductPageShell
      title={impurity.name}
      description={impurity.description}
      trail={[
        { href: "/products", label: "Products" },
        { href: `/products/${product.id}`, label: product.name },
      ]}
    >
      <DetailLayout
        item={impurity}
        structure={
          <StructureVisual
            name={impurity.name}
            formula={impurity.molecularFormula}
            weight={impurity.molecularWeight}
            sequenceSources={[impurity.iupacName, impurity.synonym, impurity.name]}
            image={impurity.structureImage}
          />
        }
      >
        <TextDetails item={impurity} />
      </DetailLayout>

      {others.length > 0 && (
        <ItemSection title="Related Products" subtitle={`Other ${product.name}-related products`}>
          {others.map((item) => (
            <ItemCard key={item.id} item={item} href={`/products/${product.id}/${item.id}`} />
          ))}
        </ItemSection>
      )}
    </ProductPageShell>
  )
}
