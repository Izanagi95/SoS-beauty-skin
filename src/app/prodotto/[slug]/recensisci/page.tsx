import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ReviewForm } from "./ReviewForm";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Scrivi una recensione", robots: { index: false } };

export default async function WriteReviewPage(props: PageProps<"/prodotto/[slug]/recensisci">) {
  const { slug } = await props.params;
  const user = await requireUser(`/prodotto/${slug}/recensisci`);
  const product = await prisma.product.findUnique({ where: { slug }, include: { brand: true } });
  if (!product || product.stato !== "approvata") notFound();

  const existing = await prisma.review.findUnique({
    where: { productId_userId: { productId: product.id, userId: user.id } },
    include: { receipt: true },
  });

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6">
      <Link href={`/prodotto/${slug}`} className="inline-flex items-center gap-1 text-sm text-muted hover:underline">
        <Icon name="arrowLeft" /> {product.brand?.nome} {product.nome}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{existing ? "Modifica la tua recensione" : "Scrivi una recensione"}</h1>
      <p className="mt-1 text-sm text-muted">
        Ogni recensione viene letta da una persona prima della pubblicazione. Con lo scontrino ottieni il badge
        &quot;Acquisto verificato&quot; e più punti.
      </p>
      {existing && (
        <p className="mt-3 rounded-xl bg-warn-soft p-3 text-sm text-warn">
          Salvando le modifiche la recensione tornerà in moderazione.
        </p>
      )}
      <ReviewForm
        productId={product.id}
        initial={
          existing
            ? {
                voto: existing.voto,
                testo: existing.testo,
                pro: existing.pro ?? "",
                contro: existing.contro ?? "",
                mesiUtilizzo: existing.mesiUtilizzo ?? undefined,
                hasReceipt: Boolean(existing.receipt),
              }
            : undefined
        }
      />
    </main>
  );
}
