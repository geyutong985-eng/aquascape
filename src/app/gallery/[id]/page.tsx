import { getServerTranslator } from "@/lib/i18n/server";

import Link from "next/link";
import { Eye } from "@/components/icons";
import { Footer, Header } from "@/components/layouts";
import styles from "@/components/layouts/interior.module.css";
import { Button } from "@/components/ui/button";
import { DesignActions, DesignPreviewPanel, GalleryBackLink, MaterialSwatch, ModelCard } from "@/components/gallery";
import { getDesignById, getMaterialInfo, hasEditorLayout, publicDesigns } from "@/lib/designs";

interface GalleryDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}

export function generateStaticParams() {
  return publicDesigns.map((design) => ({ id: design.id }));
}

export default async function GalleryDetailPage({ params, searchParams }: GalleryDetailPageProps) {
  const t = await getServerTranslator();
  const { id } = await params;
  const { from } = await searchParams;
  const showGalleryLink = from === "home";
  const design = getDesignById(id);

  if (!design) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-4 pt-20 text-center">
          <h1 className="text-3xl font-heading text-foreground">{t("设计不存在")}</h1>
          <p className="mt-3 text-muted-foreground">{t("这个设计可能已经下架，或者链接写错了。")}</p>
          <Button asChild className="mt-6">
            <Link href="/gallery">{t("灵感图库")}</Link>
          </Button>
        </main>
      </div>
    );
  }

  const editable = hasEditorLayout(design);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <div className="mx-auto max-w-7xl px-5 pb-20 pt-28 md:pt-32 lg:px-9">
          <nav className={`${styles.enter} mb-6 flex items-center justify-between gap-4`}>
            <div className="flex flex-wrap items-center gap-3">
              <GalleryBackLink />
            </div>
            {showGalleryLink ? (
              <Button asChild variant="brand">
                <Link href="/gallery">{t("灵感图库")}</Link>
              </Button>
            ) : null}
          </nav>

          <section className={`${styles.follow} grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-14`}>
            <DesignPreviewPanel design={design} />

            <aside className="flex">
              <div className="flex w-full flex-col">
                <div className="flex flex-wrap items-center gap-2 text-sm text-brand">
                  <span>{t(design.style)}</span>
                  <span aria-hidden>·</span>
                  <span>{t(editable ? "可编辑模板" : "灵感参考")}</span>
                </div>
                <h1 className="heading-1 mt-3 text-balance">{t(design.title)}</h1>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(design.description)}</p>

                <div className="mt-6 grid grid-cols-2 gap-4 border-t border-brand/15 pt-5 text-sm">
                  <Info label={t("作者")} value={design.author} />
                  <Info label={t("鱼缸尺寸")} value={`${design.tankSize.length}×${design.tankSize.width}×${design.tankSize.height}cm`} />
                  <Info label={t("模型数量")} value={t("{count} 个模型", { count: design.models.length })} />
                  <Info label={t("浏览量")} value={`${design.viewCount}`} icon={<Eye className="h-4 w-4" />} />
                </div>

                <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 border-t border-brand/15 pt-4">
                  <p className="text-sm text-muted-foreground">{t("参考价格区间")}</p>
                  <p className="text-2xl font-medium tabular-nums">¥{design.priceMin}–{design.priceMax}</p>
                </div>

                <div className="mt-auto grid gap-3 pt-6">
                  <Button asChild variant="brand" size="lg">
                    {editable ? (
                      <Link href={`/editor?template=${design.id}#new`}>{t("以此为基础")}</Link>
                    ) : (
                      <Link href="/customize">{t("从空缸开始设计")}</Link>
                    )}
                  </Button>
                  <DesignActions />
                </div>
              </div>
            </aside>
          </section>

          <section className="mt-12 border-t border-brand/15 pt-10">
            <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
              <div>
                <h2 className="mt-2 text-2xl font-heading text-foreground md:text-3xl">{t("模板构成")}</h2>
              </div>
            </div>

            <div className="grid items-start gap-8 lg:grid-cols-[minmax(360px,1.15fr)_minmax(280px,0.85fr)_minmax(220px,0.7fr)]">
              <div>
                <SectionHeading title={t("模型清单")} />
                <div className="mt-4 divide-y divide-brand/10">
                  {design.models.map((model) => (
                    <ModelCard key={`${model.name}-${model.material}`} model={model} />
                  ))}
                </div>
              </div>

              <div>
                <SectionHeading title={t("材质说明")} />
                <div className="mt-4 divide-y divide-brand/10">
                  {design.materials.map((material) => {
                    const info = getMaterialInfo(material);
                    const colors = design.models.filter((model) => model.material === material).map((model) => model.color);
                    return <MaterialSwatch key={material} name={material} desc={info?.desc} fit={info?.fit} colors={colors} />;
                  })}
                </div>
              </div>

              <div>
                <SectionHeading title={t("颜色")} />
                <div className="mt-4 divide-y divide-brand/10">
                  {design.colors.map((color) => (
                    <div key={color.name} className="flex items-center gap-3 py-4">
                      <span className="h-8 w-8 rounded-full border border-border" style={{ backgroundColor: color.value }} />
                      <div>
                        <p className="text-sm font-medium text-foreground">{t(color.name)}</p>
                        <p className="text-xs text-muted-foreground">{color.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function SectionHeading({ title }: { title: string }) {
  return <h3 className="text-lg font-medium text-brand">{title}</h3>;
}

function Info({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 flex items-center gap-1 font-medium text-foreground">
        {icon}
        {value}
      </p>
    </div>
  );
}
