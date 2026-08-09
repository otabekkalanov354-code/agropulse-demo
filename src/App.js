import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  LayoutDashboard, Boxes, Zap, Bot, Bell, ChevronLeft, ChevronRight,
  RotateCcw, Sun, BatteryCharging, Thermometer, Wind, Droplets,
  Flame, TrendingDown, X, Radio, CloudSnow, Lock, Mail, Leaf, LogOut,
  Loader2,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip,
} from "recharts";

/* ------------------------------------------------------------------ */
/* Дизайн-токены                                                       */
/* ------------------------------------------------------------------ */
const C = {
  bg: "#0A100D",
  surface: "#111B16",
  surface2: "#16221C",
  surface3: "#1C2A23",
  border: "rgba(255,255,255,0.08)",
  text: "#EAF3EE",
  dim: "#7E9A8C",
  dim2: "#587266",
  primary: "#1FBE86",
  primaryGlow: "#57F0B4",
  amber: "#F0A83B",
  coral: "#E4574A",
  ice: "#58C4E6",
};

const FONT_DISPLAY = "'Space Grotesk', 'Inter', sans-serif";
const FONT_BODY = "'Inter', sans-serif";
const FONT_MONO = "'IBM Plex Mono', monospace";

/* ------------------------------------------------------------------ */
/* Сценарий — раздел 31 ТЗ, сжат в 7 стадий, ровно соответствующих     */
/* циклу Sensors→Data→Analytics→Prediction→AI Decision→Control→Optim.  */
/* ------------------------------------------------------------------ */
const PIPELINE = [
  { key: "sensors", label: "Датчики" },
  { key: "data", label: "Данные" },
  { key: "analytics", label: "Аналитика" },
  { key: "prediction", label: "Прогноз" },
  { key: "decision", label: "Решение\nAI" },
  { key: "control", label: "Управление\nоборудованием" },
  { key: "optimization", label: "Оптимизация" },
];

const STAGES = [
  {
    caption: "Кластер работает в штатном режиме",
    narration: "Все 12 теплиц в норме. Солнечная генерация покрывает основную нагрузку.",
  },
  {
    caption: "Термонакопитель заряжается избыточным теплом",
    narration: "Датчики фиксируют профицит тепловой энергии — накопитель заряжается впрок.",
  },
  {
    caption: "Пришёл прогноз: похолодание −5°C через 6 часов",
    narration: "AI получает метеопрогноз и сопоставляет его с тепловой инерцией теплиц.",
  },
  {
    caption: "AI прогнозирует рост тепловой нагрузки в Теплице №07",
    narration: "Температура в Теплице №07 начинает медленно отклоняться от целевой.",
  },
  {
    caption: "AI формирует рекомендацию и поднимает алерт",
    narration: "Порог отклонения превышен — система предлагает конкретное действие, а не просто уведомление.",
  },
  {
    caption: "Насос и накопитель включаются в работу",
    narration: "Тепловой насос №4 наращивает мощность, термонакопитель начинает разрядку.",
  },
  {
    caption: "Температура восстановлена, перерасход энергии предотвращён",
    narration: "Целевой микроклимат удержан без дополнительного расхода газа.",
  },
];
const MAX_STAGE = STAGES.length - 1;

const TEMP_TRACE = [23.0, 22.9, 22.7, 22.3, 21.8, 21.1, 20.6, 20.9, 21.6, 22.2, 22.6, 22.8];
const TARGET_TEMP = 23.0;
const REVEAL_BY_STAGE = [1, 2, 4, 6, 8, 10, 12];

const BASE_GREENHOUSES = [
  { id: "gh01", name: "Теплица №01", crop: "Томаты", temp: 22.6, humidity: 64, status: "normal" },
  { id: "gh02", name: "Теплица №02", crop: "Огурцы", temp: 23.1, humidity: 67, status: "normal" },
  { id: "gh03", name: "Теплица №03", crop: "Перец", temp: 22.9, humidity: 61, status: "normal" },
  { id: "gh04", name: "Теплица №04", crop: "Томаты", temp: 23.3, humidity: 66, status: "normal" },
  { id: "gh05", name: "Теплица №05", crop: "Клубника", temp: 21.9, humidity: 70, status: "normal" },
  { id: "gh06", name: "Теплица №06", crop: "Огурцы", temp: 22.4, humidity: 63, status: "normal" },
  { id: "gh07", name: "Теплица №07", crop: "Томаты", temp: 23.0, humidity: 68, status: "normal" },
  { id: "gh08", name: "Теплица №08", crop: "Перец", temp: 22.7, humidity: 65, status: "normal" },
  { id: "gh09", name: "Теплица №09", crop: "Клубника", temp: 23.2, humidity: 69, status: "normal" },
  { id: "gh10", name: "Теплица №10", crop: "Томаты", temp: 22.5, humidity: 62, status: "normal" },
  { id: "gh11", name: "Теплица №11", crop: "Огурцы", temp: 23.0, humidity: 64, status: "normal" },
  { id: "gh12", name: "Теплица №12", crop: "Перец", temp: 22.8, humidity: 66, status: "normal" },
];

const CHAT_PROMPTS = [
  {
    q: "Что сейчас происходит?",
    a: (s) =>
      s >= 6
        ? "Ситуация в Теплице №07 разрешена. Температура восстановлена до 22.8°C при целевых 23°C. Тепловой насос №4 и термонакопитель вернулись в штатный режим."
        : s >= 4
        ? "В Теплице №07 фиксируется отклонение температуры от целевой на фоне похолодания снаружи. AI сформировал рекомендацию: увеличить мощность теплового насоса №4 и задействовать накопленное тепло."
        : "Все объекты работают в штатном режиме, отклонений от целевых показателей не обнаружено.",
  },
  {
    q: "Почему теплица №07 охлаждается?",
    a: (s) =>
      s >= 3
        ? "Прогноз погоды показывает похолодание на 5°C в течение 6 часов. Тепловая инерция Теплицы №07 ниже средней по кластеру, поэтому отклик на внешнее похолодание проявляется быстрее, чем в соседних теплицах."
        : "На текущий момент отклонений в Теплице №07 не зафиксировано.",
  },
  {
    q: "Сколько энергии мы сэкономили?",
    a: (s) =>
      s >= 6
        ? "Использование накопленного тепла вместо доп. включения газового контура предотвратило перерасход примерно на 42 кВт·ч за эпизод."
        : "Расчёт экономии появится после завершения текущего эпизода — рекомендация ещё выполняется.",
  },
];

/* ------------------------------------------------------------------ */
/* Производное состояние сцены — единый источник правды для всех экранов */
/* ------------------------------------------------------------------ */
function useScene(stage) {
  return useMemo(() => {
    const gh07Temp = TEMP_TRACE[Math.min(REVEAL_BY_STAGE[stage] - 1, TEMP_TRACE.length - 1)];
    const gh07Status = stage >= 4 && stage < 6 ? "warning" : "normal";

    const solarKw = [128, 142, 151, 149, 146, 158, 171][stage];
    const gridKw = [54, 49, 52, 61, 68, 58, 46][stage];
    const consumptionKw = solarKw + gridKw;
    const thermalPct = [62, 71, 74, 76, 74, 61, 49][stage];
    const thermalDirection = stage <= 2 ? "charging" : stage <= 4 ? "hold" : "discharging";

    const greenhouses = BASE_GREENHOUSES.map((g) =>
      g.id === "gh07" ? { ...g, temp: gh07Temp, status: gh07Status } : g
    );

    const alerts = [
      {
        id: "a-info-1",
        severity: "information",
        message: "Плановое обслуживание Холодильной установки №2 запланировано на завтра.",
        time: "3 ч назад",
      },
    ];
    if (stage >= 4) {
      alerts.unshift({
        id: "a-gh07",
        severity: stage >= 6 ? "resolved" : "high",
        message:
          "Теплица №07: температура снижается быстрее нормы (" +
          gh07Temp.toFixed(1) +
          "°C, цель 23°C). Прогнозируется дальнейшее похолодание.",
        time: stage >= 6 ? "устранено" : "только что",
      });
    }

    const aiSummary =
      stage >= 6
        ? "Эпизод в Теплице №07 закрыт: температура восстановлена, перерасход энергии предотвращён (≈42 кВт·ч)."
        : stage >= 4
        ? "В Теплице №07 наблюдается снижение температуры. Рекомендовано увеличить мощность теплового насоса №4 и использовать накопленное тепло."
        : stage >= 2
        ? "Получен прогноз похолодания на 6 часов вперёд. AI отслеживает тепловую инерцию объектов."
        : "Все объекты в норме, отклонений от целевых показателей не обнаружено.";

    const controlCenter =
      stage >= 4
        ? {
            situation: `Температура в Теплице №07 снижается быстрее нормы: ${gh07Temp.toFixed(
              1
            )}°C при целевых 23°C.`,
            prediction:
              "Без вмешательства к ночи температура опустится ниже допустимого предела на фоне похолодания снаружи.",
            action: "Увеличить мощность теплового насоса №4, использовать накопленное тепло из термонакопителя.",
            expected: "Температура вернётся к целевому значению без дополнительного расхода газа.",
            saving: "≈42 кВт·ч",
            status: stage >= 6 ? "выполнено" : stage >= 5 ? "выполняется" : "предложено",
          }
        : null;

    return {
      gh07Temp, gh07Status, solarKw, gridKw, consumptionKw, thermalPct, thermalDirection,
      greenhouses, alerts, aiSummary, controlCenter,
      weatherBanner: stage >= 2 && stage < 6,
      revealCount: REVEAL_BY_STAGE[stage],
      overallStatus: stage >= 4 && stage < 6 ? "warning" : "normal",
      savedKwh: stage >= 6 ? 42 : null,
    };
  }, [stage]);
}

/* ------------------------------------------------------------------ */
/* Мелкие переиспользуемые блоки                                       */
/* ------------------------------------------------------------------ */
function StatusPill({ status }) {
  const map = {
    normal: { c: C.primary, label: "Норма" },
    warning: { c: C.amber, label: "Внимание" },
    critical: { c: C.coral, label: "Критично" },
  };
  const s = map[status] || map.normal;
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: "4px 10px", borderRadius: 999, fontSize: 11, fontFamily: FONT_MONO,
        letterSpacing: 0.4, textTransform: "uppercase",
        background: `${s.c}22`, color: s.c, border: `1px solid ${s.c}55`,
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: 99, background: s.c }} />
      {s.label}
    </span>
  );
}

function Card({ children, style }) {
  return (
    <div
      style={{
        background: C.surface2, border: `1px solid ${C.border}`, borderRadius: 14,
        padding: 14, ...style,
      }}
    >
      {children}
    </div>
  );
}

function MetricCard({ icon, label, value, unit, accent }) {
  return (
    <Card style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.dim, fontSize: 11 }}>
        {icon}
        <span style={{ fontFamily: FONT_BODY }}>{label}</span>
      </div>
      <div style={{ marginTop: 8, display: "flex", alignItems: "baseline", gap: 4 }}>
        <span style={{ fontFamily: FONT_DISPLAY, fontSize: 22, color: accent || C.text }}>{value}</span>
        <span style={{ fontFamily: FONT_MONO, fontSize: 11, color: C.dim }}>{unit}</span>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Экран авторизации — эмуляция подключения к реальному кластеру       */
/* ------------------------------------------------------------------ */
const LOGIN_STEPS = [
  "Проверка учётных данных…",
  "Подключение к шлюзу IoT…",
  "Синхронизация 142 датчиков…",
  "Загрузка состояния кластера…",
];

function LoginScreen({ onSuccess }) {
  const [phase, setPhase] = useState("idle"); // idle | authing | step | done
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (phase !== "authing") return;
    if (stepIdx >= LOGIN_STEPS.length) {
      const t = setTimeout(onSuccess, 350);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStepIdx((i) => i + 1), 480);
    return () => clearTimeout(t);
  }, [phase, stepIdx, onSuccess]);

  const login = () => { setPhase("authing"); setStepIdx(0); };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", padding: "40px 22px 28px", justifyContent: "space-between" }}>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: `${C.primary}22`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Leaf size={18} color={C.primary} />
          </div>
          <span style={{ fontFamily: FONT_DISPLAY, fontSize: 18, color: C.text }}>AgroPulse</span>
        </div>
        <div style={{ marginTop: 22, fontFamily: FONT_MONO, fontSize: 10.5, color: C.dim2, textTransform: "uppercase", letterSpacing: 0.6 }}>
          Оператор кластера
        </div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 20, color: C.text, marginTop: 2 }}>
          Агрокластер «Зелёная Долина»
        </div>
        <div style={{ fontSize: 11.5, color: C.dim, marginTop: 4, fontFamily: FONT_BODY }}>
          Участок 12А · 142 датчика · зона E
        </div>
      </div>

      {phase === "idle" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={fieldLabel}>Email</label>
          <div style={fieldWrap}>
            <Mail size={14} color={C.dim} />
            <input readOnly value="operator@agropulse.demo" style={fieldInput} />
          </div>
          <label style={fieldLabel}>Пароль</label>
          <div style={fieldWrap}>
            <Lock size={14} color={C.dim} />
            <input readOnly value="••••••••" style={fieldInput} />
          </div>
          <button onClick={login} style={primaryBtn}>Войти в кластер</button>
          <div style={{ fontSize: 10.5, color: C.dim2, textAlign: "center", fontFamily: FONT_MONO, marginTop: 2 }}>
            демо-доступ оператора · режим только для чтения
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingBottom: 20 }}>
          {LOGIN_STEPS.map((label, i) => {
            const state = i < stepIdx ? "done" : i === stepIdx ? "active" : "future";
            return (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {state === "done" ? (
                  <span style={{ width: 16, height: 16, borderRadius: 99, background: C.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#052A1E" }}>✓</span>
                ) : state === "active" ? (
                  <Loader2 size={16} color={C.ice} className="spin" />
                ) : (
                  <span style={{ width: 16, height: 16, borderRadius: 99, border: `1px solid ${C.border}` }} />
                )}
                <span style={{ fontSize: 12.5, fontFamily: FONT_MONO, color: state === "future" ? C.dim2 : C.text }}>{label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const fieldLabel = { fontSize: 10.5, color: C.dim, fontFamily: FONT_MONO, textTransform: "uppercase", letterSpacing: 0.4 };
const fieldWrap = { display: "flex", alignItems: "center", gap: 8, background: C.surface2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 12px" };
const fieldInput = { background: "transparent", border: "none", outline: "none", color: C.text, fontFamily: FONT_MONO, fontSize: 12.5, width: "100%" };
const primaryBtn = { marginTop: 6, padding: "12px 0", borderRadius: 10, background: C.primary, border: "none", color: "#052A1E", fontFamily: FONT_BODY, fontWeight: 600, fontSize: 13.5, cursor: "pointer" };

/* ------------------------------------------------------------------ */
/* Экраны                                                               */
/* ------------------------------------------------------------------ */
function DashboardScreen({ scene, goToGh07 }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: FONT_DISPLAY, fontSize: 19, color: C.text }}>Агрокластер</span>
          <StatusPill status={scene.overallStatus} />
        </div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 11, color: C.dim, marginTop: 4 }}>
          12 теплиц · 4 холод. установки · 18 насосов · 6 накопителей
        </div>
      </div>

      {scene.weatherBanner && (
        <div
          style={{
            display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
            borderRadius: 12, background: `${C.ice}18`, border: `1px solid ${C.ice}44`,
          }}
        >
          <CloudSnow size={18} color={C.ice} />
          <span style={{ fontSize: 12.5, color: C.text, fontFamily: FONT_BODY }}>
            Прогноз: похолодание −5°C в течение 6 часов
          </span>
        </div>
      )}

      <div style={{ display: "flex", gap: 10 }}>
        <MetricCard icon={<Sun size={14} />} label="Солнечная генерация" value={scene.solarKw} unit="кВт" accent={C.primaryGlow} />
        <MetricCard icon={<Zap size={14} />} label="Потребление" value={scene.consumptionKw} unit="кВт" />
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <MetricCard icon={<BatteryCharging size={14} />} label="Термонакопитель" value={scene.thermalPct} unit="%" accent={C.ice} />
        <MetricCard
          icon={<Bell size={14} />}
          label="Активные алерты"
          value={scene.alerts.filter((a) => a.severity !== "resolved").length}
          unit={scene.alerts.some((a) => a.severity === "high") ? "требуют внимания" : ""}
          accent={scene.alerts.some((a) => a.severity === "high") ? C.amber : C.text}
        />
      </div>

      {scene.savedKwh && (
        <Card style={{ background: `${C.primary}14`, border: `1px solid ${C.primary}44` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.primaryGlow, fontFamily: FONT_MONO, fontSize: 11 }}>
            <TrendingDown size={14} />
            ПРЕДОТВРАЩЁННЫЙ ПЕРЕРАСХОД
          </div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 24, color: C.text, marginTop: 4 }}>
            {scene.savedKwh} кВт·ч
          </div>
        </Card>
      )}

      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.dim, fontSize: 11, fontFamily: FONT_MONO, textTransform: "uppercase" }}>
          <Bot size={13} /> Сводка AI
        </div>
        <div style={{ marginTop: 6, fontSize: 13, lineHeight: 1.45, color: C.text, fontFamily: FONT_BODY }}>
          {scene.aiSummary}
        </div>
        {scene.overallStatus === "warning" && (
          <button onClick={goToGh07} style={btnGhost}>
            Открыть Теплицу №07 →
          </button>
        )}
      </Card>
    </div>
  );
}

function ObjectsScreen({ scene, onSelect }) {
  return (
    <div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 17, color: C.text, marginBottom: 10 }}>Теплицы</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {scene.greenhouses.map((g) => (
          <div
            key={g.id}
            onClick={() => onSelect(g.id)}
            style={{
              cursor: "pointer", background: C.surface2, borderRadius: 12, padding: 10,
              border: g.status === "warning" ? `1px solid ${C.amber}77` : `1px solid ${C.border}`,
              boxShadow: g.status === "warning" ? `0 0 0 1px ${C.amber}33, 0 0 14px ${C.amber}22` : "none",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12.5, color: C.text, fontFamily: FONT_BODY }}>{g.name}</span>
              <span style={{ width: 6, height: 6, borderRadius: 99, background: g.status === "warning" ? C.amber : C.primary }} />
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 15, color: g.status === "warning" ? C.amber : C.text, marginTop: 4 }}>
              {g.temp.toFixed(1)}°C
            </div>
            <div style={{ fontSize: 10.5, color: C.dim, marginTop: 2 }}>{g.crop}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function GreenhouseDetail({ scene, onClose }) {
  const chartData = TEMP_TRACE.map((v, i) => ({
    hour: i,
    actual: i < scene.revealCount ? v : null,
    target: TARGET_TEMP,
  }));
  return (
    <div
      style={{
        position: "absolute", inset: 0, background: C.bg, borderRadius: 34,
        padding: 18, overflowY: "auto", zIndex: 20,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: FONT_DISPLAY, fontSize: 18, color: C.text }}>Теплица №07</span>
        <button onClick={onClose} style={iconBtn}><X size={16} color={C.dim} /></button>
      </div>
      <div style={{ marginTop: 6 }}><StatusPill status={scene.gh07Status} /></div>

      <div style={{ marginTop: 16, fontSize: 11, color: C.dim, fontFamily: FONT_MONO, textTransform: "uppercase" }}>
        Факт vs Цель
      </div>
      <div style={{ height: 140, marginTop: 6 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid stroke={C.border} vertical={false} />
            <XAxis dataKey="hour" hide />
            <YAxis domain={[20, 24]} tick={{ fill: C.dim, fontSize: 9 }} width={30} />
            <Tooltip
              contentStyle={{ background: C.surface3, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 11 }}
              labelFormatter={() => ""}
            />
            <Line type="monotone" dataKey="target" stroke={C.dim2} strokeDasharray="4 4" dot={false} strokeWidth={1.5} />
            <Line type="monotone" dataKey="actual" stroke={C.amber} dot={false} strokeWidth={2.5} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
        <MetricCard icon={<Thermometer size={14} />} label="Температура" value={scene.gh07Temp.toFixed(1)} unit="°C / 23°C" accent={scene.gh07Status === "warning" ? C.amber : C.text} />
        <MetricCard icon={<Droplets size={14} />} label="Влажность" value="68" unit="% / 65%" />
      </div>

      <div style={{ marginTop: 14 }}>
        <div style={{ fontSize: 11, color: C.dim, fontFamily: FONT_MONO, textTransform: "uppercase", marginBottom: 6 }}>Оборудование</div>
        <Card>
          <Row icon={<Flame size={14} color={C.primary} />} label="Тепловой насос №4" value={scene.gh07Status === "warning" || scene.gh07Temp < 22 ? "Вкл · наращивает мощность" : "Вкл"} />
          <Row icon={<Wind size={14} color={C.ice} />} label="Вентиляция" value="28%" />
          <Row icon={<BatteryCharging size={14} color={C.ice} />} label="Термонакопитель" value={scene.thermalDirection === "discharging" ? "Разряжается" : "Резерв"} />
        </Card>
      </div>
    </div>
  );
}

function Row({ icon, label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: C.text, fontFamily: FONT_BODY }}>
        {icon} {label}
      </div>
      <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: C.dim }}>{value}</span>
    </div>
  );
}

function EnergyScreen({ scene }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 17, color: C.text }}>
        Генерация → Накопление → Потребление
      </div>

      <Card>
        <div style={{ fontSize: 11, color: C.dim, fontFamily: FONT_MONO, textTransform: "uppercase" }}>Источники</div>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <MetricCard icon={<Sun size={14} />} label="Солнце" value={scene.solarKw} unit="кВт" accent={C.primaryGlow} />
          <MetricCard icon={<Zap size={14} />} label="Сеть" value={scene.gridKw} unit="кВт" />
        </div>
      </Card>

      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 11, color: C.dim, fontFamily: FONT_MONO, textTransform: "uppercase" }}>Термонакопитель</span>
          <span style={{ fontSize: 10.5, color: scene.thermalDirection === "discharging" ? C.amber : C.ice, fontFamily: FONT_MONO }}>
            {scene.thermalDirection === "discharging" ? "▼ разрядка" : scene.thermalDirection === "charging" ? "▲ зарядка" : "резерв"}
          </span>
        </div>
        <div style={{ marginTop: 10, height: 10, borderRadius: 6, background: C.surface3, overflow: "hidden" }}>
          <div
            style={{
              width: `${scene.thermalPct}%`, height: "100%", borderRadius: 6,
              background: `linear-gradient(90deg, ${C.ice}, ${C.primary})`,
              transition: "width 0.6s ease",
            }}
          />
        </div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 20, color: C.text, marginTop: 8 }}>{scene.thermalPct}%</div>
      </Card>

      <Card>
        <div style={{ fontSize: 11, color: C.dim, fontFamily: FONT_MONO, textTransform: "uppercase" }}>Потребление</div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 26, color: C.text, marginTop: 6 }}>
          {scene.consumptionKw} <span style={{ fontFamily: FONT_MONO, fontSize: 13, color: C.dim }}>кВт всего</span>
        </div>
      </Card>
    </div>
  );
}

function AiScreen({ scene, stage, chatLog, onAsk }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 17, color: C.text }}>AI Control Center</div>

      {scene.controlCenter ? (
        <Card style={{ border: `1px solid ${C.ice}44` }}>
          <CcRow label="Ситуация" text={scene.controlCenter.situation} />
          <CcRow label="Прогноз" text={scene.controlCenter.prediction} />
          <CcRow label="Рекомендуемое действие" text={scene.controlCenter.action} highlight />
          <CcRow label="Ожидаемый результат" text={scene.controlCenter.expected} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
            <span style={{ fontFamily: FONT_MONO, fontSize: 11, color: C.dim }}>Оценка экономии</span>
            <span style={{ fontFamily: FONT_DISPLAY, fontSize: 16, color: C.primaryGlow }}>{scene.controlCenter.saving}</span>
          </div>
          <div style={{ marginTop: 6 }}>
            <span
              style={{
                fontSize: 10.5, fontFamily: FONT_MONO, padding: "3px 8px", borderRadius: 999,
                background: `${C.ice}18`, color: C.ice, border: `1px solid ${C.ice}44`,
              }}
            >
              {scene.controlCenter.status}
            </span>
          </div>
        </Card>
      ) : (
        <Card><span style={{ fontSize: 12.5, color: C.dim }}>Нет активных рекомендаций — все объекты в норме.</span></Card>
      )}

      <div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 15, color: C.text, marginBottom: 8 }}>Спросить AI</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
          {chatLog.map((m, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ alignSelf: "flex-end", background: C.primary, color: "#052A1E", fontSize: 12.5, padding: "8px 11px", borderRadius: "12px 12px 2px 12px", maxWidth: "85%", fontFamily: FONT_BODY }}>
                {m.q}
              </div>
              <div style={{ alignSelf: "flex-start", background: C.surface3, color: C.text, fontSize: 12.5, padding: "8px 11px", borderRadius: "12px 12px 12px 2px", maxWidth: "88%", lineHeight: 1.45, fontFamily: FONT_BODY }}>
                {m.a}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {CHAT_PROMPTS.map((p) => (
            <button key={p.q} onClick={() => onAsk(p)} style={chip}>
              {p.q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function CcRow({ label, text, highlight }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 10, color: C.dim, textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontSize: 12.5, color: highlight ? C.primaryGlow : C.text, lineHeight: 1.4, marginTop: 2, fontFamily: FONT_BODY }}>{text}</div>
    </div>
  );
}

function AlertsScreen({ scene }) {
  const sevLabel = { high: "внимание", resolved: "устранено", information: "информация" };
  return (
    <div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 17, color: C.text, marginBottom: 10 }}>Алерты</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {scene.alerts.map((a) => {
          const sevColor = a.severity === "high" ? C.amber : a.severity === "resolved" ? C.primary : C.ice;
          return (
            <Card key={a.id} style={{ border: `1px solid ${sevColor}44` }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 10, color: sevColor, textTransform: "uppercase" }}>
                  {sevLabel[a.severity]}
                </span>
                <span style={{ fontFamily: FONT_MONO, fontSize: 10, color: C.dim }}>{a.time}</span>
              </div>
              <div style={{ fontSize: 12.5, color: C.text, marginTop: 6, lineHeight: 1.4, fontFamily: FONT_BODY }}>{a.message}</div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Полоса-конвейер (сигнатурный элемент)                               */
/* ------------------------------------------------------------------ */
function Pipeline({ stage }) {
  return (
    <div style={{ display: "flex", alignItems: "center", width: "100%" }}>
      {PIPELINE.map((node, i) => {
        const state = i < stage ? "done" : i === stage ? "active" : "future";
        const color = state === "future" ? C.dim2 : state === "active" ? C.ice : C.primary;
        return (
          <React.Fragment key={node.key}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 64 }}>
              <div
                style={{
                  width: 13, height: 13, borderRadius: 99,
                  background: state === "future" ? "transparent" : color,
                  border: `2px solid ${color}`,
                  boxShadow: state === "active" ? `0 0 12px 3px ${color}88` : "none",
                  transition: "all 0.4s ease",
                }}
              />
              <span
                style={{
                  marginTop: 6, fontSize: 9.5, fontFamily: FONT_MONO, textAlign: "center",
                  color: state === "future" ? C.dim2 : C.text, whiteSpace: "pre-line", lineHeight: 1.2,
                }}
              >
                {node.label}
              </span>
            </div>
            {i < PIPELINE.length - 1 && (
              <div style={{ flex: 1, height: 2, background: i < stage ? C.primary : C.border, marginBottom: 18, transition: "background 0.4s ease" }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Каркас / навигация                                                  */
/* ------------------------------------------------------------------ */
const TABS = [
  { key: "dashboard", label: "Обзор", icon: LayoutDashboard },
  { key: "objects", label: "Объекты", icon: Boxes },
  { key: "energy", label: "Энергия", icon: Zap },
  { key: "ai", label: "AI", icon: Bot },
  { key: "alerts", label: "Алерты", icon: Bell },
];

const btnGhost = {
  marginTop: 10, width: "100%", padding: "9px 0", borderRadius: 9,
  background: "transparent", border: `1px solid ${C.amber}66`, color: C.amber,
  fontFamily: FONT_BODY, fontSize: 12, cursor: "pointer",
};
const iconBtn = { background: C.surface2, border: `1px solid ${C.border}`, borderRadius: 999, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const chip = {
  fontSize: 11.5, fontFamily: FONT_BODY, padding: "7px 11px", borderRadius: 999,
  background: C.surface3, color: C.text, border: `1px solid ${C.border}`, cursor: "pointer",
};

export default function AgroPulseDemo() {
  const [authed, setAuthed] = useState(false);
  const [stage, setStage] = useState(0);
  const [tab, setTab] = useState("dashboard");
  const [detailOpen, setDetailOpen] = useState(false);
  const [chatLog, setChatLog] = useState([]);
  const scene = useScene(stage);

  const next = useCallback(() => setStage((s) => Math.min(MAX_STAGE, s + 1)), []);
  const prev = useCallback(() => setStage((s) => Math.max(0, s - 1)), []);
  const reset = useCallback(() => {
    setStage(0); setTab("dashboard"); setDetailOpen(false); setChatLog([]);
  }, []);
  const logout = useCallback(() => { setAuthed(false); reset(); }, [reset]);

  const onSelectGreenhouse = (id) => { if (id === "gh07") setDetailOpen(true); };
  const goToGh07 = () => { setTab("objects"); setDetailOpen(true); };
  const onAsk = (p) => setChatLog((log) => [...log, { q: p.q, a: p.a(stage) }]);

  return (
    <div
      style={{
        minHeight: "100%", width: "100%", background: `radial-gradient(1200px 600px at 50% -10%, #14261F 0%, ${C.bg} 55%)`,
        display: "flex", flexDirection: "column", alignItems: "center", padding: "28px 16px 40px",
        fontFamily: FONT_BODY, boxSizing: "border-box",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 0; height: 0; }
        .spin { animation: apspin 1s linear infinite; }
        @keyframes apspin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      {/* Панель ведущего презентацию */}
      {authed && (
        <div style={{ width: "100%", maxWidth: 880, marginBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 20, color: C.text, letterSpacing: 0.2 }}>
                AgroPulse <span style={{ color: C.primary }}>·</span> Демо для жюри
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 11.5, color: C.dim, marginTop: 3, display: "flex", alignItems: "center", gap: 6 }}>
                <Radio size={12} color={C.primary} /> Этап {stage + 1} / {STAGES.length} — {STAGES[stage].caption}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={logout} style={{ ...iconBtn, width: 34, height: 34 }} title="Выйти"><LogOut size={14} color={C.dim} /></button>
              <button onClick={reset} style={{ ...iconBtn, width: 34, height: 34 }} title="Сбросить сценарий"><RotateCcw size={15} color={C.dim} /></button>
              <button onClick={prev} disabled={stage === 0} style={{ ...iconBtn, width: 34, height: 34, opacity: stage === 0 ? 0.4 : 1 }}><ChevronLeft size={16} color={C.text} /></button>
              <button
                onClick={next}
                disabled={stage === MAX_STAGE}
                style={{
                  ...iconBtn, width: "auto", height: 34, padding: "0 16px", gap: 6,
                  background: stage === MAX_STAGE ? C.surface2 : C.primary,
                  border: "none", opacity: stage === MAX_STAGE ? 0.5 : 1,
                }}
              >
                <span style={{ color: stage === MAX_STAGE ? C.dim : "#052A1E", fontFamily: FONT_BODY, fontSize: 12.5, fontWeight: 600 }}>Далее</span>
                <ChevronRight size={15} color={stage === MAX_STAGE ? C.dim : "#052A1E"} />
              </button>
            </div>
          </div>
          <div style={{ marginTop: 6, fontSize: 12, color: C.dim, fontStyle: "italic" }}>{STAGES[stage].narration}</div>

          <div style={{ marginTop: 16, padding: "14px 18px", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14 }}>
            <Pipeline stage={stage} />
          </div>
        </div>
      )}

      {/* Мокап телефона */}
      <div
        style={{
          width: 358, height: 726, background: "#000", borderRadius: 44, padding: 12,
          boxShadow: `0 30px 80px -20px rgba(0,0,0,0.7), 0 0 0 1px ${C.border}`, position: "relative",
        }}
      >
        <div style={{ width: "100%", height: "100%", background: C.bg, borderRadius: 32, overflow: "hidden", position: "relative", display: "flex", flexDirection: "column" }}>
          {/* статус-бар */}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 18px 0", fontFamily: FONT_MONO, fontSize: 11, color: C.dim }}>
            <span>09:41</span>
            {authed && (
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 5, height: 5, borderRadius: 99, background: C.primary, boxShadow: `0 0 6px ${C.primary}` }} />
                ОНЛАЙН
              </span>
            )}
          </div>

          {!authed ? (
            <LoginScreen onSuccess={() => setAuthed(true)} />
          ) : (
            <>
              {/* контент */}
              <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px 90px", position: "relative" }}>
                {tab === "dashboard" && <DashboardScreen scene={scene} goToGh07={goToGh07} />}
                {tab === "objects" && <ObjectsScreen scene={scene} onSelect={onSelectGreenhouse} />}
                {tab === "energy" && <EnergyScreen scene={scene} />}
                {tab === "ai" && <AiScreen scene={scene} stage={stage} chatLog={chatLog} onAsk={onAsk} />}
                {tab === "alerts" && <AlertsScreen scene={scene} />}
                {detailOpen && <GreenhouseDetail scene={scene} onClose={() => setDetailOpen(false)} />}
              </div>

              {/* нижняя навигация */}
              <div
                style={{
                  position: "absolute", bottom: 0, left: 0, right: 0, height: 78,
                  background: `${C.surface}EE`, backdropFilter: "blur(8px)", borderTop: `1px solid ${C.border}`,
                  display: "flex", alignItems: "flex-start", paddingTop: 10,
                }}
              >
                {TABS.map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.key;
                  const badge = t.key === "alerts" ? scene.alerts.filter((a) => a.severity !== "resolved").length : 0;
                  return (
                    <div
                      key={t.key}
                      onClick={() => { setTab(t.key); setDetailOpen(false); }}
                      style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", position: "relative" }}
                    >
                      <Icon size={19} color={active ? C.primary : C.dim} />
                      {badge > 0 && (
                        <span style={{ position: "absolute", top: -3, right: "28%", width: 14, height: 14, borderRadius: 99, background: C.coral, fontSize: 8.5, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO }}>
                          {badge}
                        </span>
                      )}
                      <span style={{ fontSize: 9.5, color: active ? C.primary : C.dim, fontFamily: FONT_BODY }}>{t.label}</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ marginTop: 18, fontSize: 11, color: C.dim2, fontFamily: FONT_MONO, textAlign: "center", maxWidth: 360 }}>
        Демо-режим · данные симулированы для презентации сценария из спецификации AgroPulse
      </div>
    </div>
  );
}