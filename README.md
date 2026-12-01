# Seguiment de pes

Aplicació web personal i minimalista per registrar pesos, explorar tendències i conservar una còpia local de les dades. La interfície, els informes i les dates són en català.

## Funcions

- Resum del període: pes final, canvi, ritme setmanal, mitjana, mínim, màxim i variabilitat.
- Evolució amb registres diaris i mitjanes mòbils de 3, 7, 14 o 30 dies.
- Filtre global per períodes predefinits o dates personalitzades.
- Distribució per setmana, quinzena, mes o trimestre.
- Boxplot per dia de la setmana per comparar pujades, baixades i distribucions.
- Canvi setmanal (mitjana de cada setmana vs. l'anterior) amb la millor i la pitjor setmana.
- Histograma de fluctuació diària amb amplada d'interval configurable.
- IMC i calendari mensual, setmanal i anual.
- Historial agrupat, ordenable i amb eliminació de registres.
- Previsió amb quatre models, comparativa, horitzons de 30, 60 o 90 dies i estimacions intermèdies. El rang entre models no és un interval de confiança.
- Exportació CSV del període visible, compatible amb fulls de càlcul (separador `;` i decimals catalans).
- PWA bàsica i ús local sense comptes.

## Desenvolupament

Requisits: Node.js 20 o superior.

```bash
npm install
npm run dev
```

El servidor local arrenca a `http://localhost:3000`.

### Validació i producció

```bash
npm run lint
npm run build
npm run preview
```

## Arquitectura

- `App.tsx`: estat de pantalla, càrrega, filtre temporal global i navegació.
- `components/`: visualitzacions i controls reutilitzables. Les seccions més pesades es carreguen amb `React.lazy`.
- `utils/statsUtils.ts`: filtres, agrupacions, estadístiques i mitjanes mòbils. Els càlculs principalment són d’una sola passada.
- `utils/exportUtils.ts`: serialització i descàrrega CSV.
- `services/dataService.ts`: sincronització del full publicat, validació bàsica i persistència en `localStorage`.
- `utils/predictionUtils.ts`: models de tendència i previsió.
- `public/sw.js`: cache PWA amb actualització per versió.

## Dades i privadesa

Els registres locals es guarden al navegador amb la clau `localWeightData`. Si la font remota no està disponible, la darrera còpia local continua sent utilitzable. En una càrrega inicial sense cap dada, es mostren dades de demostració clarament identificades.

L’exportació CSV genera una còpia local; no envia cap dada a un servei addicional.

## Decisions tècniques

- La interfície mostra una sola secció alhora per reduir càlculs, listeners i nodes del DOM.
- Les dades de gràfiques es filtren una vegada a `App` i es comparteixen entre components.
- Els gràfics llargs se submostren visualment sense alterar les dades originals ni l’exportació.
- Tailwind es compila durant el build; no s’utilitza un runtime CDN.
- Les dades de l’estat no són consell mèdic.
- Les previsions parteixen de l'últim registre del període seleccionat i fan servir els registres disponibles dels 90 dies anteriors. Són extrapolacions orientatives, no garanties.

## Treball futur

La proposta detallada i prioritzada és a [FUTURE_WORK.md](FUTURE_WORK.md).
