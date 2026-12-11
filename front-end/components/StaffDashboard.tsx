'use client';

import { FormEvent, useEffect, useState } from 'react';
import { aulaApi } from '@/lib/api';
import type {
  ClassBlock,
  Room,
  RoomReportItem,
  SecretaryAccount,
  Session,
} from '@/lib/types';
import DashboardShell from './DashboardShell';

type StaffMode = 'secretaria' | 'administrador';

type StaffDashboardProps = {
  session: Session;
  mode: StaffMode;
};

export default function StaffDashboard({ session, mode }: StaffDashboardProps) {
  const nav =
    mode === 'secretaria'
      ? [
          { id: 'clases', label: 'Gestionar clases' },
          { id: 'consultas', label: 'Consultas' },
        ]
      : [
          { id: 'salas', label: 'Gestionar salas' },
          { id: 'clases', label: 'Gestionar clases' },
          { id: 'usuarios', label: 'Cuentas de Secretaría' },
          { id: 'consultas', label: 'Consultas' },
        ];

  const [active, setActive] = useState(nav[0].id);
  const [classRows, setClassRows] = useState<ClassBlock[]>([]);
  const [roomRows, setRoomRows] = useState<Room[]>([]);
  const [reportRows, setReportRows] = useState<RoomReportItem[]>([]);
  const [secretaryRows, setSecretaryRows] = useState<SecretaryAccount[]>([]);
  const [editingSecretary, setEditingSecretary] =
    useState<SecretaryAccount | null>(null);
  const [editingClass, setEditingClass] = useState<ClassBlock | null>(null);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [classes, rooms] = await Promise.all([
          aulaApi.clases(),
          aulaApi.salas(),
        ]);

        setClassRows(classes);
        setRoomRows(rooms);

        try {
          setReportRows(await aulaApi.reportes());
        } catch {
          setReportRows([]);
        }

        if (mode === 'administrador') {
          setSecretaryRows(await aulaApi.secretarias());
        }
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : 'No se pudo cargar la información del servidor.',
        );
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [mode]);

  async function saveClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const salaId = String(data.get('salaId') ?? '');
    const sala = roomRows.find((room) => room.id === salaId);

    if (!sala) {
      setMessage('Selecciona una sala registrada.');
      return;
    }

    const payload = {
      codigo: String(data.get('codigo') ?? '').trim(),
      asignatura: String(data.get('asignatura') ?? '').trim(),
      seccion: Number(data.get('seccion') ?? 1),
      profesor: String(data.get('profesor') ?? '').trim(),
      dia: String(data.get('dia') ?? ''),
      inicio: String(data.get('inicio') ?? ''),
      fin: String(data.get('fin') ?? ''),
      sede: String(data.get('sede') ?? '').trim(),
      salaId,
    };

    try {
      if (editingClass) {
        const updated = await aulaApi.actualizarClase(editingClass.id, payload);
        setClassRows((current) =>
          current.map((item) => (item.id === editingClass.id ? updated : item)),
        );
        setEditingClass(null);
        setMessage('Clase actualizada correctamente.');
      } else {
        const created = await aulaApi.crearClase(payload);
        setClassRows((current) => [...current, created]);
        setMessage('Clase guardada correctamente.');
      }
      form.reset();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'No se pudo guardar la clase.',
      );
    }
  }

  async function deleteClass(id: string) {
    try {
      await aulaApi.eliminarClase(id);
      setClassRows((current) => current.filter((item) => item.id !== id));
      if (editingClass?.id === id) setEditingClass(null);
      setMessage('Clase eliminada.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'No se pudo eliminar la clase.',
      );
    }
  }

  async function saveRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const payload = {
      numero: String(data.get('numero') ?? '').trim(),
      piso: Number(data.get('piso') ?? 0),
      edificio: String(data.get('edificio') ?? '').trim(),
      direccion: String(data.get('direccion') ?? '').trim(),
    };

    try {
      if (editingRoom) {
        const updated = await aulaApi.actualizarSala(editingRoom.id, payload);
        setRoomRows((current) =>
          current.map((room) => (room.id === editingRoom.id ? updated : room)),
        );
        setEditingRoom(null);
        setMessage('Sala actualizada correctamente.');
      } else {
        const created = await aulaApi.crearSala(payload);
        setRoomRows((current) => [...current, created]);
        setMessage('Sala guardada correctamente.');
      }
      form.reset();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'No se pudo guardar la sala.',
      );
    }
  }

  async function deleteRoom(id: string) {
    try {
      await aulaApi.eliminarSala(id);
      setRoomRows((current) => current.filter((item) => item.id !== id));
      if (editingRoom?.id === id) setEditingRoom(null);
      setMessage('Sala eliminada.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'No se pudo eliminar la sala.',
      );
    }
  }

  async function addSecretary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    try {
      const created = await aulaApi.crearSecretaria({
        nombre: String(data.get('nombre') ?? '').trim(),
        correo: String(data.get('correo') ?? '').trim(),
        contrasena: String(data.get('contrasena') ?? ''),
        sede: String(data.get('sede') ?? '').trim(),
      });

      setSecretaryRows((current) => [...current, created]);
      setMessage('Cuenta de Secretaría creada correctamente.');
      form.reset();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'No se pudo crear la cuenta de Secretaría.',
      );
    }
  }

  async function updateSecretary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingSecretary) return;

    const data = new FormData(event.currentTarget);
    const nombre = String(data.get('nombre') ?? '').trim();
    const sede = String(data.get('sede') ?? '').trim();
    const contrasena = String(data.get('contrasena') ?? '');
    if (
      !window.confirm(
        `¿Confirmas los cambios para la cuenta ${editingSecretary.correo}?`,
      )
    ) {
      return;
    }

    try {
      const updated = await aulaApi.actualizarSecretaria(
        editingSecretary.correo,
        {
          nombre,
          sede,
          ...(contrasena ? { contrasena } : {}),
        },
      );
      setSecretaryRows((current) =>
        current.map((account) =>
          account.correo === editingSecretary.correo ? updated : account,
        ),
      );
      setEditingSecretary(null);
      setMessage('Cuenta de Secretaría actualizada correctamente.');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'No se pudo actualizar la cuenta de Secretaría.',
      );
    }
  }

  async function deleteSecretary(account: SecretaryAccount) {
    if (
      !window.confirm(
        `¿Confirmas que deseas eliminar la cuenta de ${account.nombre} (${account.correo})?`,
      )
    ) {
      return;
    }

    try {
      await aulaApi.eliminarSecretaria(account.correo);
      setSecretaryRows((current) =>
        current.filter((item) => item.correo !== account.correo),
      );
      if (editingSecretary?.correo === account.correo) {
        setEditingSecretary(null);
      }
      setMessage('Cuenta de Secretaría eliminada.');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'No se pudo eliminar la cuenta de Secretaría.',
      );
    }
  }

  return (
    <DashboardShell
      session={session}
      nav={nav}
      active={active}
      onNavigate={setActive}
    >
      {message && <div className="notice">{message}</div>}

      {active === 'clases' && (
        <ClassManagement
          rows={classRows}
          rooms={roomRows}
          loading={loading}
          editing={editingClass}
          onEdit={(item) => {
            setEditingClass(item);
            setMessage('');
          }}
          onCancelEdit={() => setEditingClass(null)}
          onSubmit={saveClass}
          onDelete={deleteClass}
        />
      )}

      {active === 'salas' && (
        <RoomManagement
          rows={roomRows}
          loading={loading}
          editing={editingRoom}
          onEdit={(room) => {
            setEditingRoom(room);
            setMessage('');
          }}
          onCancelEdit={() => setEditingRoom(null)}
          onSubmit={saveRoom}
          onDelete={deleteRoom}
        />
      )}

      {active === 'usuarios' && mode === 'administrador' && (
        <SecretaryManagement
          rows={secretaryRows}
          loading={loading}
          editing={editingSecretary}
          onEdit={(account) => {
            setEditingSecretary(account);
            setMessage('');
          }}
          onCancelEdit={() => setEditingSecretary(null)}
          onSubmit={addSecretary}
          onUpdate={updateSecretary}
          onDelete={deleteSecretary}
        />
      )}

      {active === 'consultas' && (
        <Reports
          classRows={classRows}
          roomRows={roomRows}
          reportRows={reportRows}
          loading={loading}
        />
      )}
    </DashboardShell>
  );
}

type ClassManagementProps = {
  rows: ClassBlock[];
  rooms: Room[];
  loading: boolean;
  editing: ClassBlock | null;
  onEdit: (item: ClassBlock) => void;
  onCancelEdit: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onDelete: (id: string) => void;
};

function ClassManagement({
  rows,
  rooms,
  loading,
  editing,
  onEdit,
  onCancelEdit,
  onSubmit,
  onDelete,
}: ClassManagementProps) {
  const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

  return (
    <>
      <PageHeader
        kicker="Secretaría"
        title="Gestionar clases"
        text="Registra, edita o elimina los bloques de clase y la sala asignada."
      />

      <section className="form-section">
        <h2>{editing ? `Editar clase: ${editing.asignatura}` : 'Agregar clase'}</h2>
        <form
          key={editing?.id ?? 'new-class'}
          className="form-grid"
          onSubmit={onSubmit}
        >
          <label>
            Código
            <input name="codigo" defaultValue={editing?.codigo ?? ''} />
          </label>
          <label>
            Asignatura
            <input
              name="asignatura"
              required
              defaultValue={editing?.asignatura ?? ''}
            />
          </label>
          <label>
            Sección
            <input
              name="seccion"
              type="number"
              min="1"
              max="99"
              required
              defaultValue={editing?.seccion ?? 1}
            />
          </label>
          <label>
            Profesor
            <input
              name="profesor"
              required
              defaultValue={editing?.profesor ?? ''}
            />
          </label>
          <label>
            Día
            <select name="dia" required defaultValue={editing?.dia ?? days[0]}>
              {days.map((day) => (
                <option key={day}>{day}</option>
              ))}
            </select>
          </label>
          <label>
            Inicio
            <input
              name="inicio"
              type="time"
              required
              defaultValue={editing?.inicio ?? ''}
            />
          </label>
          <label>
            Término
            <input
              name="fin"
              type="time"
              required
              defaultValue={editing?.fin ?? ''}
            />
          </label>
          <label>
            Sede
            <input
              name="sede"
              required
              defaultValue={editing?.sede ?? 'Valparaíso'}
            />
          </label>
          <label>
            Sala
            <select
              name="salaId"
              required
              defaultValue={editing?.salaId ?? ''}
            >
              <option value="" disabled>
                Selecciona una sala
              </option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.edificio} · Sala {room.numero}
                </option>
              ))}
            </select>
          </label>
          <div className="form-actions">
            {editing && (
              <button
                type="button"
                className="secondary"
                onClick={onCancelEdit}
              >
                Cancelar
              </button>
            )}
            <button className="primary" disabled={rooms.length === 0}>
              {editing ? 'Guardar cambios' : 'Agregar clase'}
            </button>
          </div>
        </form>
      </section>

      <section className="table-section">
        <h2>Clases registradas</h2>
        {loading ? (
          <EmptyState text="Cargando clases…" />
        ) : rows.length === 0 ? (
          <EmptyState text="No hay clases registradas." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Asignatura</th>
                  <th>Horario</th>
                  <th>Sala</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.asignatura}</strong>
                      <small>
                        {item.codigo} · Sección {item.seccion} · {item.profesor}
                      </small>
                    </td>
                    <td>
                      {item.dia}
                      <small>
                        {item.inicio}–{item.fin}
                      </small>
                    </td>
                    <td>
                      {item.sala?.edificio ?? 'Edificio sin informar'}
                      <small>Sala {item.sala?.numero ?? '—'}</small>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => onEdit(item)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => onDelete(item.id)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

type RoomManagementProps = {
  rows: Room[];
  loading: boolean;
  editing: Room | null;
  onEdit: (room: Room) => void;
  onCancelEdit: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onDelete: (id: string) => void;
};

function RoomManagement({
  rows,
  loading,
  editing,
  onEdit,
  onCancelEdit,
  onSubmit,
  onDelete,
}: RoomManagementProps) {
  return (
    <>
      <PageHeader
        kicker="Administración"
        title="Gestionar salas"
        text="Registra, edita o elimina salas disponibles en el sistema."
      />

      <section className="form-section">
        <h2>{editing ? `Editar sala ${editing.numero}` : 'Agregar sala'}</h2>
        <form
          key={editing?.id ?? 'new-room'}
          className="form-grid"
          onSubmit={onSubmit}
        >
          <label>
            Número de sala
            <input
              name="numero"
              required
              defaultValue={editing?.numero ?? ''}
            />
          </label>
          <label>
            Piso
            <input
              name="piso"
              type="number"
              min="0"
              max="30"
              required
              defaultValue={editing?.piso ?? 1}
            />
          </label>
          <label>
            Edificio
            <input
              name="edificio"
              required
              defaultValue={editing?.edificio ?? ''}
            />
          </label>
          <label>
            Dirección
            <input
              name="direccion"
              required
              defaultValue={editing?.direccion ?? ''}
            />
          </label>
          <div className="form-actions">
            {editing && (
              <button
                type="button"
                className="secondary"
                onClick={onCancelEdit}
              >
                Cancelar
              </button>
            )}
            <button className="primary">
              {editing ? 'Guardar cambios' : 'Agregar sala'}
            </button>
          </div>
        </form>
      </section>

      <section className="table-section">
        <h2>Salas registradas</h2>
        {loading ? (
          <EmptyState text="Cargando salas…" />
        ) : rows.length === 0 ? (
          <EmptyState text="No hay salas registradas." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Edificio</th>
                  <th>Sala</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((room) => (
                  <tr key={room.id}>
                    <td>
                      <strong>{room.edificio}</strong>
                      <small>{room.direccion}</small>
                    </td>
                    <td>
                      Sala {room.numero}
                      <small>Piso {room.piso}</small>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => onEdit(room)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => onDelete(room.id)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

type SecretaryManagementProps = {
  rows: SecretaryAccount[];
  loading: boolean;
  editing: SecretaryAccount | null;
  onEdit: (account: SecretaryAccount) => void;
  onCancelEdit: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onUpdate: (event: FormEvent<HTMLFormElement>) => void;
  onDelete: (account: SecretaryAccount) => void;
};

function SecretaryManagement({
  rows,
  loading,
  editing,
  onEdit,
  onCancelEdit,
  onSubmit,
  onUpdate,
  onDelete,
}: SecretaryManagementProps) {
  return (
    <>
      <PageHeader
        kicker="Administración"
        title="Cuentas de Secretaría"
        text="Las cuentas de Secretaría son creadas por el administrador del sistema."
      />

      {editing && (
        <section className="form-section">
          <h2>Editar cuenta de Secretaría</h2>
          <form key={editing.correo} className="form-grid" onSubmit={onUpdate}>
            <label>
              Nombre completo
              <input
                name="nombre"
                required
                maxLength={80}
                defaultValue={editing.nombre}
              />
            </label>
            <label>
              Sede
              <input
                name="sede"
                required
                maxLength={100}
                defaultValue={editing.sede}
              />
            </label>
            <label>
              Nueva contraseña (opcional)
              <input
                type="password"
                name="contrasena"
                minLength={6}
                maxLength={128}
                autoComplete="new-password"
              />
            </label>
            <div className="form-actions">
              <button
                type="button"
                className="secondary"
                onClick={onCancelEdit}
              >
                Cancelar
              </button>
              <button className="primary" type="submit">
                Guardar cambios
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="form-section">
        <h2>Crear cuenta</h2>
        <form className="form-grid" onSubmit={onSubmit}>
          <label>
            Nombre completo
            <input name="nombre" required maxLength={80} />
          </label>
          <label>
            Correo institucional (@uv.cl)
            <input
              type="email"
              name="correo"
              required
              placeholder="nombre@uv.cl"
            />
          </label>
          <label>
            Sede
            <input
              name="sede"
              required
              maxLength={100}
              defaultValue="Valparaíso"
            />
          </label>
          <label>
            Contraseña temporal
            <input type="password" name="contrasena" required minLength={6} />
          </label>
          <div className="form-actions">
            <button className="primary" type="submit">
              Crear cuenta de Secretaría
            </button>
          </div>
        </form>
      </section>

      <section className="table-section">
        <h2>Secretarías registradas</h2>
        {loading ? (
          <EmptyState text="Cargando cuentas…" />
        ) : rows.length === 0 ? (
          <EmptyState text="No hay cuentas de Secretaría registradas." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Sede</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((account) => (
                  <tr key={account.correo}>
                    <td>{account.nombre}</td>
                    <td>{account.correo}</td>
                    <td>{account.sede}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => onEdit(account)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => onDelete(account)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

type ReportsProps = {
  classRows: ClassBlock[];
  roomRows: Room[];
  reportRows: RoomReportItem[];
  loading: boolean;
};

function Reports({ classRows, roomRows, reportRows, loading }: ReportsProps) {
  const rows =
    reportRows.length > 0
      ? reportRows
      : roomRows.map((room) => ({
          edificio: room.edificio,
          numero: room.numero,
          piso: room.piso,
          clases: classRows.filter((item) => item.salaId === room.id).length,
          minutos: 0,
        }));

  return (
    <>
      <PageHeader
        kicker="Consultas"
        title="Uso de salas"
        text="Resumen de ocupación construido con los datos entregados por el backend."
      />

      {loading ? (
        <EmptyState text="Cargando consulta…" />
      ) : (
        <>
          <div className="stats">
            <article>
              <strong>{classRows.length}</strong>
              <span>Bloques registrados</span>
            </article>
            <article>
              <strong>{roomRows.length}</strong>
              <span>Salas registradas</span>
            </article>
          </div>

          {rows.length === 0 ? (
            <EmptyState text="No hay datos para mostrar en la consulta." />
          ) : (
            <section className="table-section">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Edificio</th>
                      <th>Sala</th>
                      <th>Bloques</th>
                      {reportRows.length > 0 && <th>Minutos semanales</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((room, index) => (
                      <tr key={`${room.edificio}-${room.numero}-${index}`}>
                        <td>{room.edificio}</td>
                        <td>
                          Sala {room.numero} · Piso {room.piso}
                        </td>
                        <td>{room.clases}</td>
                        {reportRows.length > 0 && <td>{room.minutos} min</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="empty-state">{text}</div>;
}

type PageHeaderProps = {
  kicker: string;
  title: string;
  text: string;
};

function PageHeader({ kicker, title, text }: PageHeaderProps) {
  return (
    <header className="page-header">
      <span className="page-kicker">{kicker}</span>
      <h1>{title}</h1>
      <p>{text}</p>
    </header>
  );
}
