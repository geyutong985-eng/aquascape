import { Header, Footer } from "@/components/layouts"
import { ProductQuestions } from "@/components/features/product-questions"

export default function AskAI() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <Header />
      <main className="flex-1 pt-20">
        <ProductQuestions />
      </main>
      <Footer />
    </div>
  )
}
