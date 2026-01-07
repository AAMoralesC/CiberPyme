import { Head, Link, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

type Item = { id:number; title:string; published:boolean; created:string };
type LinkItem = { url: string | null; label: string; active: boolean };
type PageProps = { questionnaires?: { data: Item[]; links: LinkItem[] } };

export default function Index() {
  const { questionnaires } = usePage<PageProps>().props;
  const rows  = questionnaires?.data  ?? [];
  const links = questionnaires?.links ?? [];

  return (
    <>
      <Head title="Cuestionarios" />
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">Cuestionarios</h3>
        <Link href="/dashboard" className="btn btn-outline-secondary btn-sm">Volver</Link>
      </div>
      <div className="card">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>#</th><th>Título</th><th>Estado</th><th>Creado</th><th></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-4">Sin cuestionarios</td></tr>
                )}
                {rows.map((q) => (
                  <tr key={q.id}>
                    <td>{q.id}</td>
                    <td>{q.title}</td>
                    <td>
                      <span className={`badge ${q.published ? 'text-bg-success' : 'text-bg-secondary'}`}>
                        {q.published ? 'Publicado' : 'Borrador'}
                      </span>
                    </td>
                    <td>{q.created}</td>
                    <td className="text-end">
                      <Link href={`/admin/questionnaires/${q.id}`} className="btn btn-sm btn-primary">
                        Abrir
                      </Link>
                      <Link
                      href={`/admin/questionnaires/${q.id}/preview`}
                      className="btn btn-sm btn-outline-secondary"
                      // Si prefieres abrir en otra pestaña, descomenta:
                      // target="_blank" rel="noopener"
                    >
                      Previsualizar
                    </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card-footer d-flex gap-2 flex-wrap">
          {links.map((l, i) => (
            <Link key={i} href={l.url ?? '#'} className={`btn btn-sm ${l.active ? 'btn-primary' : 'btn-outline-secondary'}`}
              dangerouslySetInnerHTML={{ __html: l.label }} />
          ))}
        </div>
      </div>
    </>
  );
}

Index.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>;
