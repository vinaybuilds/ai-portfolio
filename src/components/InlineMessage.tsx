export default function InlineMessage({ children }: { children: string }) {
  return <p className="text-secondary text-sm leading-6">{children}</p>;
}
