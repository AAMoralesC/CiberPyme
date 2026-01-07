import { Head, Link, usePage } from '@inertiajs/react';

type Item = { id:number; title:string; is_published:boolean; created_at:string };
type PageProps = { items: Item[] };

export default function List(){
  const { items } = usePage<PageProps>().props;

  return (
    <>
      <Head title="Cuestionarios" />
      <h2 className="fw-bold mb-3">Cuestionarios</h2>
      <div className="list-group">
        {items.map(it => (
          <Link
            key={it.id}
            href={`/admin/questionnaires/${it.id}`}
            className="list-group-item list-group-item-action d-flex justify-content-between"
          >
            <span>{it.title}</span>
            <small className={`badge ${it.is_published ? 'text-bg-success' : 'text-bg-secondary'}`}>
              {it.is_published ? 'Publicado' : 'Borrador'}
            </small>
          </Link>
        ))}
        {items.length === 0 && <div className="text-muted">Aún no hay cuestionarios.</div>}
      </div>
    </>
  );
}
