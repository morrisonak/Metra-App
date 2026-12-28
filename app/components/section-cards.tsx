import { Card, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";

export function SectionCards({ management, represented, activeDays }: {
  management: number;
  represented: number;
  activeDays: number;
}) {
  const cards = [
    { label: "Inspections", value: management + represented },
    { label: "Active days", value: activeDays },
    { label: "Management", value: management, color: "bg-chart-1" },
    { label: "Represented", value: represented, color: "bg-chart-2" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 @4xl/main:grid-cols-4">
      {cards.map(({ label, value, color }) => (
        <Card key={label} className="py-4">
          <CardHeader className="px-4">
            <CardDescription className="flex items-center gap-2">
              {color && <span className={`size-2 rounded-full ${color}`} />}
              {label}
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {value.toLocaleString("en-US")}
            </CardTitle>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
