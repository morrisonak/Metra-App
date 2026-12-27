import { useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { SectionCards } from "./section-cards";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "~/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";

const chartConfig = {
  management: { label: "Management", color: "var(--chart-1)" },
  represented: { label: "Represented", color: "var(--chart-2)" },
};

interface ChartData {
  date: string;
  management: number;
  represented: number;
}

const formatDate = (date: string, year = true) =>
  new Date(date).toLocaleDateString("en-US", {
    timeZone: "UTC", month: "short", day: "numeric", year: year ? "numeric" : undefined,
  });

export function ChartAreaInteractive({ chartData }: { chartData: ChartData[] }) {
  const [range, setRange] = useState("90");
  const days = chartData.slice(-Number(range));
  const management = days.reduce((sum, day) => sum + day.management, 0);
  const represented = days.reduce((sum, day) => sum + day.represented, 0);
  const activeDays = days.filter(day => day.management + day.represented > 0).length;

  return (
    <section className="space-y-4 px-4 lg:px-6" aria-label="Inspection activity">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Inspection activity</h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Demo data · {formatDate(days[0].date)} – {formatDate(days[days.length - 1].date)}
          </p>
        </div>
        <ToggleGroup type="single" variant="outline" aria-label="Inspection period"
          value={range} onValueChange={value => { if (value) setRange(value); }}>
          {["7", "30", "90"].map(value => (
            <ToggleGroupItem key={value} value={value} className="px-3">{value} days</ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <SectionCards management={management} represented={represented} activeDays={activeDays} />
      <Card className="gap-3">
        <CardHeader><CardTitle>Daily inspections by staff type</CardTitle></CardHeader>
        <CardContent className="px-2 sm:px-6">
          <ChartContainer config={chartConfig} className="aspect-auto h-[230px] w-full">
            <AreaChart data={days} margin={{ right: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={20}
                tickFormatter={value => formatDate(value, false)} />
              <YAxis width={28} allowDecimals={false} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent labelFormatter={value => formatDate(value)} />} />
              {Object.keys(chartConfig).map(key => (
                <Area key={key} dataKey={key} stackId="staff" type="linear" isAnimationActive={false}
                  stroke={`var(--color-${key})`} fill={`var(--color-${key})`} fillOpacity={0.4} />
              ))}
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </section>
  );
}
