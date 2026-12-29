import { Header } from "@/components/layouts"
import { ProductQuestions } from "@/components/features/product-questions"

export default function AskAI() {
  return (
    <div className="flex h-dvh min-h-0 flex-col bg-background">
      <Header />
      <main className="flex min-h-0 flex-1 flex-col pt-[72px]">
        <ProductQuestions />
      </main>
    </div>
  )
}
