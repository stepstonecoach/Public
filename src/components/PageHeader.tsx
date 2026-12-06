import Container from "./Container";

export default function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <section className="bg-brand-800 text-white">
      <Container className="py-12 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-brand-100">{description}</p>}
      </Container>
    </section>
  );
}
