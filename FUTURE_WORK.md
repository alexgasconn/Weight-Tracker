# Treball futur

Llista prioritzada per mantenir l’eina personal, fiable i ràpida sense convertir-la en una plataforma pesada.

## Prioritat alta

### Proves i qualitat

- Afegir proves unitàries per a filtres, estadístiques, CSV, agrupacions i dates límit.
- Afegir proves d’interfície per afegir, eliminar, filtrar i exportar registres.
- Automatitzar `lint` i `build` en GitHub Actions.
- Mesurar bundle i rendiment abans i després de cada canvi gran.

### Dades personals

- Afegir importació CSV amb previsualització, mapeig de columnes i detecció de duplicats.
- Permetre exportació completa i còpia de seguretat JSON.
- Afegir una acció explícita per esborrar totes les dades locals.
- Afegir opcions de reemplaçar o conservar registres quan coincideix la data.
- Validar imports i sincronització amb un esquema de versions.

### Analítica

- Afegir filtre per dies de la setmana sobre la resta de gràfics.
- Permetre comparar el període actual amb l’anterior.
- Mostrar distribució amb violin plot només si el volum de dades ho justifica.
- Afegir velocitat de canvi, millors ratxes i consistència de registre.
- Afegir intervals de confiança més honestos a les previsions.

## Prioritat mitjana

### Experiència d’ús

- Configurar altura, objectiu opcional i unitats (`kg`/`lb`) des d’un panell de preferències.
- Guardar el període i la vista preferits localment.
- Permetre temes clar/fosc i una paleta apta per a daltonisme.
- Afegir accessos directes de teclat i una revisió completa amb lector de pantalla.
- Permetre seleccionar una data del calendari per afegir o editar el registre.
- Aclarir els casos on hi ha diversos pesatges en un mateix dia.

### PWA i rendiment

- Precache intel·ligent dels recursos generats pel build.
- Afegir indicador d’actualització disponible abans d’activar un nou service worker.
- Exportar els càlculs pesats a un Web Worker si el volum supera diversos milers de punts.
- Persistir configuració i dades amb IndexedDB si `localStorage` queda petit.
- Fer mesures amb Lighthouse i ajustar només els problemes demostrables.

## Prioritat baixa

### Integracions opcionals

- Importador específic per a Apple Health i Google Fit, amb consentiment explícit.
- Sincronització privada entre dispositius mitjançant un compte o backend personal xifrat.
- Historial d’edicions i recuperació temporal d’un registre eliminat.
- Recordatoris locals configurables; evitar notificacions agressives per defecte.

### Futur de la previsió

- Comparar models amb error fora de mostra (`MAE`/`RMSE`) i mostrar-ne la qualitat.
- Fer validació temporal en lloc d’entrenar i avaluar amb les mateixes mostres.
- Evitar etiquetes excessivament “intel·ligents” i explicar sempre els límits del model.
- Conservar diversos models només si aporten valor mesurable per a dades personals.

## No recomanat ara

- Comptes multiusuari.
- Xarxa social, gamificació competitiva o objectius imposats.
- Analítica d’IA remota que enviï dades personals a tercers.
- Gràfics decoratius sense una pregunta clara o sense millorar una decisió.
