import Container from "./Container";

export default function PageHeader({ title, description, compact }: { title: string; description?: string; compact?: boolean }) {
  return (
    <section className="bg-brand-800 text-white">
      <Container className={compact ? "py-6 sm:py-8" : "py-12 sm:py-16"}>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {description && <p className={`${compact ? "mt-1.5" : "mt-3"} max-w-2xl text-brand-100`}>{description}</p>}
      </Container>
    </section>
  );
}
