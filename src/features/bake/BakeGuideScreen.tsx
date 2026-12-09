import { Card, List, Screen, SectionLabel } from '@/ui';

const CORE = [
  ['Landbrød / hvete', '96–98 °C'],
  ['Grovbrød i form', '97–99 °C'],
  ['Rugbrød', '98–99 °C'],
  ['Focaccia', '95–96 °C'],
  ['Boller', '88–92 °C'],
];

const STEPS = [
  ['Forvarm', 'Sett jerngryta med lokk i ovnen på 250 °C i 45–60 min. Gryta må være gjennomvarm.'],
  ['Snitt', 'Vend deigen ut på bakepapir og snitt raskt med barberblad, ca. 1 cm dypt og litt på skrå.'],
  ['Med lokk', 'Løft deigen ned i gryta med papiret. Lokk på i 20 min. Dampen fra deigen gir luftig brød og glansfull skorpe.'],
  ['Uten lokk', 'Ta av lokket, senk til 230 °C og stek 20–25 min til skorpen er dypt gyllenbrun.'],
  ['Sjekk', 'Kjernetemperatur 96–98 °C, eller bank på bunnen – det skal høres hult ut.'],
  ['Avkjøl', 'La brødet hvile minst én time på rist. Krummen er ikke ferdig før den er avkjølt.'],
];

export function BakeGuideScreen() {
  return (
    <Screen title="Stekeguide" subtitle="Jerngryte, med og uten lokk" back="/bake">
      <List>
        {STEPS.map(([t, d], i) => (
          <div key={t} className="flex gap-4 px-4 py-4">
            <span className="num grid size-9 shrink-0 place-items-center rounded-full bg-accent/15 text-[1rem] font-semibold text-accent">{i + 1}</span>
            <div>
              <div className="text-[1.0625rem] font-semibold">{t}</div>
              <p className="text-[0.9375rem] text-ink-2">{d}</p>
            </div>
          </div>
        ))}
      </List>

      <SectionLabel>Kjernetemperatur</SectionLabel>
      <List>
        {CORE.map(([t, v]) => (
          <div key={t} className="flex min-h-12 items-center justify-between px-4">
            <span className="text-[1.0625rem]">{t}</span>
            <span className="num text-[1.125rem] font-semibold">{v}</span>
          </div>
        ))}
      </List>

      <SectionLabel>Uten jerngryte</SectionLabel>
      <Card>
        <p className="text-[0.9375rem] text-ink-2">
          Stek på forvarmet stekestein eller stekeplate. Sett en langpanne nederst i ovnen og hell i en kopp kokende vann når brødet settes inn. Ta ut
          vannet etter 15 min.
        </p>
      </Card>
    </Screen>
  );
}
