import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ProductImage } from "@/components/ProductImage";
import { ReviewForm } from "./ReviewForm";
import { Icon } from "@/components/Icon";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Scrivi una recensione", "Write a review"), robots: { index: false } };
}

export default async function WriteReviewPage(
  props: PageProps<"/[lang]/prodotto/[slug]/recensisci">,
) {
  const { slug } = await props.params;
  const { t, p } = await getI18n();
  // Voto scelto con le stelle nella scheda prodotto: il modulo parte già da lì
  const v = Number((await props.searchParams).voto);
  const startVoto = Number.isInteger(v) && v >= 1 && v <= 5 ? v : undefined;
  const user = await requireUser(
    `/prodotto/${slug}/recensisci${startVoto ? `?voto=${startVoto}` : ""}`,
  );
  const product = await prisma.product.findUnique({ where: { slug }, include: { brand: true } });
  if (!product || product.stato !== "approvata") notFound();

  const existing = await prisma.review.findUnique({
    where: { productId_userId: { productId: product.id, userId: user.id } },
    include: { receipt: true },
  });

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10">
      <Link
        href={p(`/prodotto/${slug}`)}
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground"
      >
        <Icon name="arrowLeft" /> {t("Torna al prodotto", "Back to the product")}
      </Link>
      <h1 className="mt-3 text-3xl font-medium">
        {existing
          ? t("Modifica la tua recensione", "Edit your review")
          : t("Scrivi una recensione", "Write a review")}
      </h1>

      <div className="card mt-5 flex items-center gap-4 p-3">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white">
          <ProductImage src={product.immagineUrl} alt="" size={64} />
        </span>
        <div className="min-w-0">
          {product.brand && (
            <p className="eyebrow truncate">{product.brand.nome.replace(/-/g, " ")}</p>
          )}
          <p className="line-clamp-2 font-medium">{product.nome}</p>
        </div>
      </div>

      {existing && (
        <p className="mt-4 flex gap-2 rounded-xl bg-warn-soft p-3 text-sm text-warn">
          <Icon name="alert" className="mt-0.5" />{" "}
          {t(
            "Salvando le modifiche la recensione tornerà in moderazione.",
            "Once you save your changes, the review goes back to moderation.",
          )}
        </p>
      )}
      <ReviewForm
        productId={product.id}
        startVoto={startVoto}
        initial={
          existing
            ? {
                voto: existing.voto,
                testo: existing.testo,
                pro: existing.pro ?? "",
                contro: existing.contro ?? "",
                mesiUtilizzo: existing.mesiUtilizzo ?? undefined,
                ricomprerei: existing.ricomprerei,
                hasReceipt: Boolean(existing.receipt),
              }
            : undefined
        }
      />
    </main>
  );
}
