import { memo, useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
} from "recharts";
import "./ProfileStats.css";

const CHART_COLORS = [
  "var(--color-primary)",
  "var(--color-accent)",
  "var(--color-success)",
  "var(--color-chart-purple)",
  "var(--color-chart-rose)",
  "var(--color-chart-teal)",
  "var(--color-text-muted)",
];

const MAX_PIE_SLICES = 6;
const PIE_OUTER_RADIUS = "62%";
const BAR_TOP_RADIUS = [6, 6, 0, 0];

const TOOLTIP_CONTENT_STYLE = {
  backgroundColor: "var(--color-surface)",
  borderColor: "var(--color-border)",
  color: "var(--color-text)",
};

const TOOLTIP_TEXT_STYLE = {
  color: "var(--color-text)",
};

const BAR_CURSOR = {
  fill: "var(--color-chart-cursor)",
};

const renderPieLabel = ({ name, value }) => `${name} (${value})`;

const groupGenresForChart = (genres) => {
  if (!Array.isArray(genres)) return [];
  const positive = genres.filter((item) => (item?.value || 0) > 0);

  let grouped = positive;
  if (positive.length > MAX_PIE_SLICES) {
    const top = positive.slice(0, MAX_PIE_SLICES);
    const othersTotal = positive
      .slice(MAX_PIE_SLICES)
      .reduce((acc, item) => acc + item.value, 0);

    grouped =
      othersTotal > 0 ? [...top, { name: "Otros", value: othersTotal }] : top;
  }

  return grouped.map((entry, idx) => ({
    ...entry,
    fill: CHART_COLORS[idx % CHART_COLORS.length],
  }));
};

export const ProfileStats = memo(function ProfileStats({ stats }) {
  const byGenre = stats?.byGenre;
  const chartGenres = useMemo(() => groupGenresForChart(byGenre), [byGenre]);

  if (!stats?.summary) return null;

  const { summary, byRating = [] } = stats;
  const hasRatings =
    Array.isArray(byRating) && byRating.some((item) => item.count > 0);

  return (
    <section
      className="stats-section"
      aria-label="Estadísticas de tu biblioteca"
    >
      <div className="stats-kpis">
        <div className="kpi-card">
          <span className="kpi-value">{summary.watchedCount ?? 0}</span>
          <span className="kpi-label">Películas vistas</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-value">{summary.watchlistCount ?? 0}</span>
          <span className="kpi-label">En pendientes</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-value">{summary.favoritesCount ?? 0}</span>
          <span className="kpi-label">Favoritas</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-value">{summary.totalHours ?? 0} h</span>
          <span className="kpi-label">Tiempo visto</span>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Géneros más vistos</h3>
          {chartGenres.length > 0 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={chartGenres}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={PIE_OUTER_RADIUS}
                    label={renderPieLabel}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="chart-empty">
              Marca películas como vistas para ver tus géneros.
            </p>
          )}
        </div>

        <div className="chart-card">
          <h3>Distribución de tus notas</h3>
          {hasRatings ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={byRating}>
                  <XAxis dataKey="rating" stroke="var(--color-text-muted)" />
                  <YAxis
                    allowDecimals={false}
                    stroke="var(--color-text-muted)"
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_CONTENT_STYLE}
                    itemStyle={TOOLTIP_TEXT_STYLE}
                    labelStyle={TOOLTIP_TEXT_STYLE}
                    cursor={BAR_CURSOR}
                  />
                  <Bar
                    dataKey="count"
                    name="Películas"
                    fill="var(--color-primary)"
                    radius={BAR_TOP_RADIUS}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="chart-empty">
              Puntúa tus películas vistas para ver la distribución de tus notas.
            </p>
          )}
        </div>
      </div>
    </section>
  );
});