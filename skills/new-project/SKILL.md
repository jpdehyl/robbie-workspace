# Skill: Crear Nuevo Proyecto DeHyl

## Cuándo usar
- Cuando JP pide crear un nuevo proyecto
- Cuando hay que abrir un PBS para un job nuevo

## Pasos

### 1. Recopilar información
Preguntar por:
- Nombre del proyecto
- Dirección completa (calle, ciudad, provincia, código postal)
- Cliente (buscar Customer No en "Dehyl I Account receivables control")
- Fechas de inicio y fin
- Tipo de trabajo (demo, abatement, etc.)
- Crew size
- Site contact
- PPE requerido
- Horario

### 2. Crear estructura en Drive

**Naming convention:** `YYMMXXX - ClientCode - ProjectName`
- YY = año (26 para 2026)
- MM = mes (02 para febrero)
- XXX = número secuencial (001, 002, etc.)

**Folder structure:**
```
📁 YYMMXXX - ClientCode - ProjectName
  ├── 📁 Health & Safety
  ├── 📁 Billing (PBS va aquí)
  ├── 📁 Daily Reports
  └── 📁 Photos
```

### 3. Crear PBS (Google Sheet)

**Template:** Copiar de un PBS existente como `PBS - Cert Demo - Kamloops MNP`

**⚠️ IMPORTANTE:** Solo modificar celdas AZUL CLARO. No tocar azul oscuro ni amarillo.

#### Celdas editables (azul claro):

| Campo | Celda | Ejemplo |
|-------|-------|---------|
| Job Number | C3 | 2602001 |
| Customer No | C4 | CN9 |
| Today's Date | C5 | January 26, 2026 |
| Project Manager | G4 | JP Dominguez |
| Site Superintendent | G5 | Oscar |
| Crew Size | J5 | 3 |
| Project Administrator | G6 | Paola Navarro |
| Project Name | D7 | Andrew Sheret Richmond |
| Project Description | D8 | Warehouse Demolition |
| Street | D9 | 4500 Vanguard Rd |
| City, Province | D10 | Richmond, BC |
| Postal Code | D11 | V6X 2P4 |
| Property Owner | D13 | NA |
| Prime Consultant | D14 | NA |
| Client Company | C16 | Russell & Sons Enterprises Inc. |
| Client Street | C17 | (si hay) |
| Client City, Province | C18 | (si hay) |
| Client Postal Code | C19 | (si hay) |
| Client Name | C21 | James Russell |
| Client Email | C22 | (si hay) |
| Client Phone | C23 | 778-710-0550 |
| Where to Email Invoices | C25 | (si hay) |
| Site Contact | C26 | Tom Blackburn 604-754-7056 |
| Project Start Date | C28 | February 2, 2026 |
| Project End Date | C29 | February 6, 2026 |
| Budgeted Revenue | H31 | $10,000.00 (o vacío para T&M) |
| Budgeted Margin % | H32 | 25% (o vacío para T&M) |
| Adjusted NAV End Date | C32 | (fecha) |
| Submit Invoice By | C35 | Upon Completion |
| Draft Invoice Required | C37 | No |
| Holdback % | C39 | No |
| Job Billing Type | C40 | T&M / LS / Unit rate |
| GST/HST Exempt | C42 | N/A |
| Purchase Order No | C47 | (si hay) |

### 4. Customer Codes
Buscar en: `Dehyl I Account receivables control` > Sheet "Customers"
- ID: 1cA_T2pzaG9lfo7I3rF5UqmUi2Q8eEce3bM1J61tPiuw

Códigos conocidos:
- CN3 = Certified Demolition (Trevor Forbes)
- CN9 = Russell & Sons (James Russell)

### 5. Crear archivo local de proyecto
En `/home/ubuntu/clawd/projects/YYMMXXX - ClientCode - ProjectName.md`

## Comandos útiles

```bash
# Copiar PBS template
gog drive copy [TEMPLATE_ID] "PBS - ProjectName" --parent [BILLING_FOLDER_ID] --account jp@dehyl.ca

# Crear folder
gog drive mkdir "YYMMXXX - ClientCode - ProjectName" --parent [PROJECTS_FOLDER_ID] --account jp@dehyl.ca

# Actualizar celda
gog sheets update [SHEET_ID] "Project Billing-Set-up Form!C3" "value" --account jp@dehyl.ca

# Leer celda
gog sheets get [SHEET_ID] "Project Billing-Set-up Form!A1:Z50" --account jp@dehyl.ca
```

## IDs importantes
- Projects folder: 1qRGYL7NylTEkjjvoZStyjPWJyWR9fI6n
- Bids folder: 1-1hwF_RdO_0Ew3oGx7f7i6UMmc4TP91f
- PBS Template (MNP): 18raD742nlu_RHzq6r8AxkLYIfhLTZmX57-MMx9Zed_o
- Customer list: 1cA_T2pzaG9lfo7I3rF5UqmUi2Q8eEce3bM1J61tPiuw
