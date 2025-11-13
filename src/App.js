import React, { useMemo, useState } from "react";

/* Маршруты и данные */
const ROUTES = { LOGIN: "login", PROJECTS: "projects", PROJECT: "project" };
const STAGES = [
    "Черновик",
    "Внутреннее согласование",
    "Внешнее согласование",
    "Утверждено",
    "Отправлено",
];
const now = () =>
    new Date().toLocaleString("ru-RU", { hour12: false });

const mockUser = {
    id: "u1",
    name: "Иван Иванов",
    email: "ivan@company.ru",
    role: "Постоянный",
};

const initialProjects = [
    {
        id: "p1",
        title: "Проект ФЗ №478: Изменения в отраслевом регулировании",
        type: "Проект НПА",
        owner: "АСПЭ · Правовое управление",
        deadline: "30.11.2025",
        stageIndex: 1,
        tags: ["ФЗ", "Приоритет"],
        watchers: ["u1", "u2", "u3"],
        approvers: [
            { id: "a1", name: "Петр Смирнов", initials: "ПС", dept: "Юр. отдел", stage: 1, status: "ожидает" },
            { id: "a2", name: "Анна Петрова", initials: "АП", dept: "Аналитика", stage: 1, status: "ожидает" },
            { id: "a3", name: "Светлана К.", initials: "СК", dept: "Коммуникации", stage: 2, status: "ожидает" },
            { id: "a4", name: "Комитет НС СР", initials: "НС", dept: "Внешн.", stage: 2, status: "ожидает" },
        ],
        materials: [
            { id: "f1", name: "Редакция_2.1.docx", size: "420 КБ", date: "10.11.2025" },
            { id: "f2", name: "Пояснительная_записка.pdf", size: "1.2 МБ", date: "08.11.2025" },
        ],
        history: [
            { id: "h1", time: "05.11.2025 11:12", text: "Создан черновик документа" },
            { id: "h2", time: "10.11.2025 18:25", text: "Открыто внутреннее согласование" },
        ],
        discussion: [
            { id: "c1", author: "Анна Петрова", initials: "АП", text: "Просьба актуализировать ссылку на постановление №123.", time: "11.11.2025 10:02" },
        ],
    },
    {
        id: "p2",
        title: "Письмо в Минэнерго: позиция по тарифному калькулятору",
        type: "Письмо",
        owner: "АСПЭ · Исполнительная дирекция",
        deadline: "20.11.2025",
        stageIndex: 2,
        tags: ["Письмо", "Срочно"],
        watchers: ["u1"],
        approvers: [
            { id: "b1", name: "Ольга Ф.", initials: "ОФ", dept: "Дирекция", stage: 1, status: "согласовано" },
            { id: "b2", name: "Комитет Правком", initials: "ПК", dept: "Внешн.", stage: 2, status: "ожидает" },
        ],
        materials: [{ id: "g1", name: "Черновик_письма.docx", size: "180 КБ", date: "10.11.2025" }],
        history: [
            { id: "x2", time: "10.11.2025 10:22", text: "Итоги внутреннего согласования: OK" },
            { id: "x3", time: "10.11.2025 10:24", text: "Открыто внешнее согласование" },
        ],
        discussion: [],
    },
];

export default function App() {
    const [route, setRoute] = useState(ROUTES.LOGIN);
    const [projects, setProjects] = useState(initialProjects);
    const [currentProjectId, setCurrentProjectId] = useState("p1");
    const [toast, setToast] = useState(null);

    const currentProject = useMemo(
        () => projects.find((p) => p.id === currentProjectId),
        [projects, currentProjectId]
    );

    const go = (r) => setRoute(r);
    const showToast = (t) => {
        setToast(t);
        setTimeout(() => setToast(null), 2000);
    };
    const updateProject = (id, fn) =>
        setProjects((prev) => prev.map((p) => (p.id === id ? fn({ ...p }) : p)));

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            {route === ROUTES.LOGIN ? (
                <Login onSuccess={() => go(ROUTES.PROJECTS)} />
            ) : (
                <Layout
                    user={mockUser}
                    onProjects={() => go(ROUTES.PROJECTS)}
                    onLogout={() => go(ROUTES.LOGIN)}
                >
                    {route === ROUTES.PROJECTS && (
                        <ProjectsPage
                            projects={projects}
                            onOpen={(id) => {
                                setCurrentProjectId(id);
                                go(ROUTES.PROJECT);
                            }}
                        />
                    )}
                    {route === ROUTES.PROJECT && currentProject && (
                        <ProjectPage
                            project={currentProject}
                            onApprove={(approverId, decision, comment) => {
                                updateProject(currentProject.id, (p) => {
                                    const a = p.approvers.find((x) => x.id === approverId);
                                    if (a) a.status = decision === "approve" ? "согласовано" : "замечания";
                                    p.history = [
                                        ...p.history,
                                        {
                                            id: Math.random().toString(36).slice(2),
                                            time: now(),
                                            text:
                                                decision === "approve"
                                                    ? `${a?.name || "Участник"} согласовал документ`
                                                    : `${a?.name || "Участник"} оставил замечания${comment ? `: "${comment}"` : ""}`,
                                        },
                                    ];
                                    // Логика этапов (мок)
                                    const stage = p.stageIndex;
                                    const stageApprovers = p.approvers.filter((x) => x.stage === stage);
                                    const allApproved =
                                        stageApprovers.length > 0 &&
                                        stageApprovers.every((x) => x.status === "согласовано");
                                    const anyChanges = stageApprovers.some((x) => x.status === "замечания");

                                    if (anyChanges) {
                                        p.history.push({
                                            id: Math.random().toString(36).slice(2),
                                            time: now(),
                                            text: "Этап откатился на 'Черновик' (мок-логика)",
                                        });
                                        p.stageIndex = 0;
                                    } else if (allApproved) {
                                        if (p.stageIndex < STAGES.length - 1) {
                                            p.stageIndex++;
                                            p.history.push({
                                                id: Math.random().toString(36).slice(2),
                                                time: now(),
                                                text: `Открыт этап: ${STAGES[p.stageIndex]}`,
                                            });
                                        }
                                    }
                                    return p;
                                });
                                showToast(decision === "approve" ? "Согласовано" : "Отправлены замечания");
                            }}
                            onAddComment={(text) => {
                                updateProject(currentProject.id, (p) => {
                                    p.discussion = [
                                        ...p.discussion,
                                        {
                                            id: Math.random().toString(36).slice(2),
                                            author: mockUser.name,
                                            initials: initials(mockUser.name),
                                            text,
                                            time: now(),
                                        },
                                    ];
                                    p.history = [
                                        ...p.history,
                                        { id: Math.random().toString(36).slice(2), time: now(), text: `${mockUser.name} добавил комментарий` },
                                    ];
                                    return p;
                                });
                                showToast("Комментарий добавлен");
                            }}
                            onAddMaterial={(name) => {
                                updateProject(currentProject.id, (p) => {
                                    p.materials = [
                                        ...p.materials,
                                        { id: Math.random().toString(36).slice(2), name, size: "—", date: new Date().toLocaleDateString("ru-RU") },
                                    ];
                                    p.history = [
                                        ...p.history,
                                        { id: Math.random().toString(36).slice(2), time: now(), text: `Загружен файл: ${name}` },
                                    ];
                                    return p;
                                });
                                showToast("Файл добавлен (мок)");
                            }}
                        />
                    )}
                </Layout>
            )}

            {toast && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 text-white px-4 py-2 shadow-lg">
                    {toast}
                </div>
            )}
        </div>
    );
}

/* Общий каркас */
function Layout({ user, onProjects, onLogout, children }) {
    return (
        <div className="grid grid-cols-[260px_1fr] min-h-screen">
            <aside className="bg-slate-900 text-slate-100 p-4 flex flex-col">
                <div className="text-xl font-extrabold mb-4">АСПЭ · ЛК</div>
                <nav className="flex flex-col gap-2">
                    <button className="text-left bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg px-3 py-2"
                            onClick={onProjects}>
                        Проекты / НПА
                    </button>
                </nav>
                <div className="mt-auto">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-9 h-9 rounded-full bg-slate-700 grid place-items-center font-bold">
                            {initials(user.name)}
                        </div>
                        <div>
                            <div className="font-semibold">{user.name}</div>
                            <div className="text-xs text-slate-400">{user.role}</div>
                        </div>
                    </div>
                    <button className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg px-3 py-2"
                            onClick={onLogout}>
                        Выйти
                    </button>
                </div>
            </aside>
            <main className="p-6">{children}</main>
        </div>
    );
}

/* Логин */
function Login({ onSuccess }) {
    return (
        <div className="min-h-screen grid place-items-center">
            <div className="w-[420px] bg-white rounded-xl shadow p-6">
                <div className="text-2xl font-extrabold mb-1">АСПЭ · Личный кабинет</div>
                <div className="text-slate-500 mb-4">Демо прототип (мок-данные)</div>
                <input className="w-full rounded-md border border-slate-300 px-3 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                       placeholder="Email" />
                <input className="w-full rounded-md border border-slate-300 px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                       placeholder="Пароль" type="password" />
                <button className="w-full rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3 py-2"
                        onClick={onSuccess}>
                    Войти
                </button>
                <div className="text-center text-slate-500 text-sm mt-2">Любой логин/пароль</div>
            </div>
        </div>
    );
}

/* Список проектов/НПА */
function ProjectsPage({ projects, onOpen }) {
    const [q, setQ] = useState("");
    const [stageFilter, setStageFilter] = useState("all");

    const filtered = useMemo(() => {
        return projects.filter((p) => {
            const matchQ =
                !q ||
                p.title.toLowerCase().includes(q.toLowerCase()) ||
                p.type.toLowerCase().includes(q.toLowerCase());
            const matchStage = stageFilter === "all" || STAGES[p.stageIndex] === stageFilter;
            return matchQ && matchStage;
        });
    }, [projects, q, stageFilter]);

    return (
        <div className="max-w-6xl mx-auto">
            <Header
                title="Проекты и НПА"
                actions={
                    <div className="flex items-center gap-2">
                        <input
                            className="w-64 rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="Поиск..."
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                        />
                        <select
                            className="rounded-md border border-slate-300 px-3 py-2 focus:outline-none"
                            value={stageFilter}
                            onChange={(e) => setStageFilter(e.target.value)}
                        >
                            <option value="all">Все этапы</option>
                            {STAGES.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>
                }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-3">
                {filtered.map((p) => (
                    <ProjectCard key={p.id} project={p} onOpen={() => onOpen(p.id)} />
                ))}
                {filtered.length === 0 && (
                    <div className="text-slate-500">Ничего не найдено</div>
                )}
            </div>
        </div>
    );
}

function ProjectCard({ project, onOpen }) {
    return (
        <div className="bg-white rounded-xl shadow p-4 hover:shadow-md transition cursor-pointer"
             onClick={onOpen}>
            <div className="flex items-center justify-between">
                <div className="font-semibold">{project.title}</div>
                <StatusPill stageIndex={project.stageIndex} />
            </div>
            <div className="text-slate-500 text-sm mt-1">
                {project.type} • {project.owner}
            </div>
            <div className="flex items-center justify-between mt-2">
                <div className="flex gap-2">
                    {project.tags.map((t) => (
                        <span key={t} className="text-xs px-2 py-1 rounded-full bg-indigo-50 text-indigo-700">
              {t}
            </span>
                    ))}
                </div>
                <div className="text-slate-500 text-sm">Дедлайн: {project.deadline}</div>
            </div>
            <div className="mt-3">
                <Stepper stageIndex={project.stageIndex} />
            </div>
        </div>
    );
}

/* Карточка проекта */
function ProjectPage({ project, onApprove, onAddComment, onAddMaterial }) {
    const [tab, setTab] = useState("overview");

    return (
        <div className="max-w-6xl mx-auto">
            <Header
                title={project.title}
                subtitle={`${project.type} • ${project.owner}`}
                right={<StatusPill stageIndex={project.stageIndex} />}
            />
            <div className="bg-white rounded-xl shadow p-4 mb-3">
                <Stepper stageIndex={project.stageIndex} />
            </div>

            <Tabs
                tabs={[
                    { id: "overview", label: "Обзор" },
                    { id: "materials", label: "Материалы" },
                    { id: "approvals", label: "Согласование" },
                    { id: "discussion", label: "Обсуждение" },
                    { id: "history", label: "История" },
                ]}
                value={tab}
                onChange={setTab}
            />

            {tab === "overview" && <Overview project={project} />}
            {tab === "materials" && (
                <Materials materials={project.materials} onAdd={onAddMaterial} />
            )}
            {tab === "approvals" && (
                <Approvals
                    approvers={project.approvers}
                    stageIndex={project.stageIndex}
                    onApprove={onApprove}
                />
            )}
            {tab === "discussion" && (
                <Discussion comments={project.discussion} onAdd={onAddComment} />
            )}
            {tab === "history" && <History items={project.history} />}
        </div>
    );
}

function Overview({ project }) {
    return (
        <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl shadow p-4">
                <div className="font-semibold mb-2">Сводка</div>
                <div className="grid grid-cols-3 gap-y-2">
                    <div className="text-slate-500">Ответственный</div>
                    <div className="col-span-2">{project.owner}</div>
                    <div className="text-slate-500">Дедлайн</div>
                    <div className="col-span-2">{project.deadline}</div>
                    <div className="text-slate-500">Теги</div>
                    <div className="col-span-2 flex gap-2">
                        {project.tags.map((t) => (
                            <span key={t} className="text-xs px-2 py-1 rounded-full bg-indigo-50 text-indigo-700">
                {t}
              </span>
                        ))}
                    </div>
                    <div className="text-slate-500">Наблюдатели</div>
                    <div className="col-span-2 flex -space-x-2">
                        {project.watchers.slice(0, 4).map((w, i) => (
                            <div key={i} className="w-8 h-8 rounded-full bg-slate-200 grid place-items-center text-sm font-bold border-2 border-white">
                                УЧ
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div className="bg-white rounded-xl shadow p-4">
                <div className="font-semibold mb-2">Последние события</div>
                <ul className="space-y-2">
                    {project.history.slice(-5).reverse().map((h) => (
                        <li key={h.id} className="text-sm">
                            <span className="text-slate-500 mr-2">{h.time}</span>
                            <span>{h.text}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

function Materials({ materials, onAdd }) {
    const [name, setName] = useState("");
    return (
        <div className="bg-white rounded-xl shadow p-4">
            <div className="flex items-center justify-between">
                <div className="font-semibold">Файлы и материалы</div>
                <div className="flex gap-2">
                    <input
                        className="w-72 rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Название файла..."
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                    <button
                        className="rounded-md bg-slate-100 hover:bg-slate-200 px-3 py-2"
                        onClick={() => {
                            if (name.trim()) onAdd(name.trim());
                            setName("");
                        }}
                    >
                        + Добавить (мок)
                    </button>
                </div>
            </div>
            <table className="w-full mt-3 text-sm">
                <thead>
                <tr className="text-left text-slate-500">
                    <th className="py-2 border-b border-slate-200">Название</th>
                    <th className="py-2 border-b border-slate-200">Размер</th>
                    <th className="py-2 border-b border-slate-200">Дата</th>
                    <th className="py-2 border-b border-slate-200"></th>
                </tr>
                </thead>
                <tbody>
                {materials.map((m) => (
                    <tr key={m.id} className="border-b border-slate-100">
                        <td className="py-2">{m.name}</td>
                        <td className="py-2">{m.size}</td>
                        <td className="py-2">{m.date}</td>
                        <td className="py-2">
                            <button className="rounded-md border border-slate-200 px-3 py-1.5 hover:bg-slate-50"
                                    onClick={() => alert("Скачать (мок)")}>
                                Скачать
                            </button>
                        </td>
                    </tr>
                ))}
                {materials.length === 0 && (
                    <tr>
                        <td className="py-3 text-slate-500" colSpan="4">Нет файлов</td>
                    </tr>
                )}
                </tbody>
            </table>
        </div>
    );
}

function Approvals({ approvers, stageIndex, onApprove }) {
    const current = approvers.filter((a) => a.stage === stageIndex);
    const upcoming = approvers.filter((a) => a.stage > stageIndex);

    return (
        <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl shadow p-4">
                <div className="font-semibold mb-2">Текущий этап: {STAGES[stageIndex]}</div>
                <ul className="space-y-2">
                    {current.length === 0 && <li className="text-slate-500 text-sm">На этом этапе согласующие не назначены</li>}
                    {current.map((a) => (
                        <li key={a.id} className="flex items-center justify-between border border-slate-200 rounded-xl p-3">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-slate-200 grid place-items-center font-bold">
                                    {a.initials}
                                </div>
                                <div>
                                    <div className="font-semibold">{a.name}</div>
                                    <div className="text-slate-500 text-sm">{a.dept}</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <StatusTiny status={a.status} />
                                {a.status === "ожидает" && (
                                    <>
                                        <button className="rounded-md bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 text-sm"
                                                onClick={() => onApprove(a.id, "approve")}>
                                            Согласовать
                                        </button>
                                        <RejectWithComment onSubmit={(c) => onApprove(a.id, "changes", c)} />
                                    </>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="bg-white rounded-xl shadow p-4">
                <div className="font-semibold mb-2">Предстоящие согласующие</div>
                <ul className="space-y-2">
                    {upcoming.length === 0 && <li className="text-slate-500 text-sm">Нет предстоящих</li>}
                    {upcoming.map((a) => (
                        <li key={a.id} className="flex items-center justify-between border border-slate-200 rounded-xl p-3">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-slate-200 grid place-items-center font-bold">
                                    {a.initials}
                                </div>
                                <div>
                                    <div className="font-semibold">{a.name}</div>
                                    <div className="text-slate-500 text-sm">{a.dept}</div>
                                </div>
                            </div>
                            <span className="text-slate-500 text-sm">Ожидает</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

function Discussion({ comments, onAdd }) {
    const [text, setText] = useState("");
    return (
        <div className="bg-white rounded-xl shadow p-4">
            <div className="font-semibold mb-3">Обсуждение</div>
            <ul className="space-y-3">
                {comments.map((c) => (
                    <li key={c.id} className="flex gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-200 grid place-items-center font-bold">
                            {c.initials}
                        </div>
                        <div className="flex-1 border border-slate-200 rounded-xl p-3 bg-slate-50">
                            <div className="flex items-center justify-between">
                                <div className="font-semibold">{c.author}</div>
                                <div className="text-slate-500 text-sm">{c.time}</div>
                            </div>
                            <div className="mt-1">{c.text}</div>
                        </div>
                    </li>
                ))}
                {comments.length === 0 && (
                    <div className="text-slate-500 text-sm">Пока нет комментариев</div>
                )}
            </ul>
            <div className="flex gap-2 mt-4">
                <input
                    className="flex-1 rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Оставьте комментарий..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                />
                <button
                    className="rounded-md bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2"
                    onClick={() => {
                        if (text.trim()) onAdd(text.trim());
                        setText("");
                    }}
                >
                    Отправить
                </button>
            </div>
        </div>
    );
}

function History({ items }) {
    return (
        <div className="bg-white rounded-xl shadow p-4">
            <div className="font-semibold mb-2">История</div>
            <ul className="space-y-2">
                {items.slice().reverse().map((h) => (
                    <li key={h.id} className="text-sm">
                        <span className="text-slate-500 mr-2">{h.time}</span>
                        <span>{h.text}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/* Малые компоненты */
function Header({ title, subtitle, actions, right }) {
    return (
        <div className="flex items-center justify-between">
            <div>
                <div className="text-xl font-extrabold">{title}</div>
                {subtitle && <div className="text-slate-500">{subtitle}</div>}
            </div>
            <div className="flex items-center gap-2">
                {actions}
                {right}
            </div>
        </div>
    );
}

function Tabs({ tabs, value, onChange }) {
    return (
        <div className="flex gap-2 my-3">
            {tabs.map((t) => (
                <button
                    key={t.id}
                    className={
                        "px-4 py-2 rounded-full border " +
                        (value === t.id
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white border-slate-200 hover:bg-slate-50")
                    }
                    onClick={() => onChange(t.id)}
                >
                    {t.label}
                </button>
            ))}
        </div>
    );
}

function Stepper({ stageIndex }) {
    return (
        <div className="flex items-center gap-4 overflow-x-auto">
            {STAGES.map((s, i) => (
                <div key={s} className="flex items-center">
                    <div className="flex items-center gap-2">
                        <div
                            className={
                                "w-6 h-6 rounded-full border grid place-items-center " +
                                (i <= stageIndex
                                    ? "border-green-500 bg-green-500 text-white"
                                    : "border-slate-300 bg-white text-slate-600")
                            }
                        >
                            {i < stageIndex ? "✓" : i === stageIndex ? "•" : ""}
                        </div>
                        <div className="whitespace-nowrap text-sm text-slate-700">{s}</div>
                    </div>
                    {i < STAGES.length - 1 && (
                        <div className="w-16 h-0.5 bg-slate-200 mx-3" />
                    )}
                </div>
            ))}
        </div>
    );
}

function StatusPill({ stageIndex }) {
    const color =
        stageIndex === 0
            ? "bg-slate-400"
            : stageIndex === 1
                ? "bg-blue-600"
                : stageIndex === 2
                    ? "bg-purple-600"
                    : stageIndex === 3
                        ? "bg-green-600"
                        : "bg-cyan-600";
    return (
        <span className={`text-white text-xs font-semibold px-2.5 py-1 rounded-full ${color}`}>
      {STAGES[stageIndex]}
    </span>
    );
}

function StatusTiny({ status }) {
    const map = {
        ожидает: "text-slate-500",
        согласовано: "text-green-600",
        замечания: "text-rose-600",
    };
    const cls = map[status] || "text-slate-500";
    return <span className={`text-sm ${cls}`}>● {status[0].toUpperCase() + status.slice(1)}</span>;
}

function RejectWithComment({ onSubmit }) {
    const [open, setOpen] = useState(false);
    const [text, setText] = useState("");
    return open ? (
        <div className="flex items-center gap-2">
            <input
                className="w-56 rounded-md border border-slate-300 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                placeholder="Комментарий к замечанию..."
                value={text}
                onChange={(e) => setText(e.target.value)}
            />
            <button
                className="rounded-md bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-sm"
                onClick={() => {
                    onSubmit(text);
                    setText("");
                    setOpen(false);
                }}
            >
                Отправить
            </button>
            <button
                className="rounded-md border border-slate-200 px-3 py-1.5 text-sm hover:bg-slate-50"
                onClick={() => setOpen(false)}
            >
                Отмена
            </button>
        </div>
    ) : (
        <button
            className="rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 px-3 py-1.5 text-sm"
            onClick={() => setOpen(true)}
        >
            Замечания
        </button>
    );
}

function initials(name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}