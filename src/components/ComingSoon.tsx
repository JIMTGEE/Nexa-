export default function ComingSoon({ title, children }: { title: string; children: string }) {
  return (
    <section>
      <h1>{title}</h1>
      <p className="empty">{children}</p>
    </section>
  );
}
