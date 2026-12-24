/** A project's picture, laid on the blue cutting mat every project shares. */
export default function Cover({ id, eager = false }: { id: string; eager?: boolean }) {
  return <span className="cover"><img src={`/art/${id}.webp`} alt="" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} /></span>
}
