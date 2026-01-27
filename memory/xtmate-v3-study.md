# XtMate v3 - Study Notes

*Estudiado: 2026-01-27*

## Overview

XtMate es una herramienta de estimación para restauración de propiedad (daño por agua, fuego, moho). V3 es un rewrite completo enfocado en simplicidad y multi-tenancy.

**Live:** https://xtmate-v3.vercel.app
**Repo:** github.com/jpdehyl/xtmate-v3
**Local:** /home/ubuntu/xtmate-v3

## Tech Stack

| Component | Technology |
|-----------|------------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict) |
| Auth | Clerk 6 + Token-based (vendors) |
| Database | Neon PostgreSQL + Drizzle ORM |
| File Storage | Vercel Blob |
| AI | Anthropic Claude + OpenAI |
| PDF/Excel | jsPDF, ExcelJS |
| Floor Plans | Konva.js |
| Email | Gmail API OAuth2 |

## Database (24 tables)

### Core
- `estimates` - Registros principales con info de propiedad, workflow status
- `levels` - Niveles de piso (B, 1, 2, 3, A)
- `rooms` - Dimensiones de cuartos, materiales, geometría
- `line_items` - Items de scope con códigos Xactimate y precios

### Organizations
- `organizations` - Multi-tenant con branding, billing
- `organization_members` - Membresía con roles RBAC

### Damage & Scope
- `annotations` - Marcadores de daño con posición, severidad
- `photos` - Fotos de documentación con GPS
- `pm_scope_items` - Observaciones PM en lenguaje simple

### Pricing
- `price_lists` - Listas de precios por región
- `price_list_items` - Entradas individuales

## RBAC (7 roles)

| Role | Level | Descripción |
|------|-------|-------------|
| admin | 100 | Acceso completo, billing, users |
| general_manager | 90 | Read all data, metrics |
| qa_manager | 80 | Review queue, approve/reject |
| estimator | 70 | Create/edit estimates, export ESX |
| pm | 70 | Field work, LiDAR, photos, annotations |
| project_admin | 60 | Docs, invoicing support |
| field_staff | 50 | View assigned work only |

## Workflow (8 stages)

1. `draft` → Creación inicial
2. `pm_assigned` → PM asignado
3. `pm_in_progress` → PM en sitio capturando
4. `pm_completed` → PM terminó
5. `estimator_review` → Estimador construyendo estimate
6. `ready_for_export` → Listo para ESX
7. `exported` → ESX generado
8. `submitted` → Enviado a carrier

## AI Endpoints

| Endpoint | Función |
|----------|---------|
| `POST /api/ai/suggest-scope` | Sugerencias de scope por tipo de daño |
| `POST /api/ai/enhance-description` | Reescribir nombres profesionalmente |
| `POST /api/ai/analyze-photo` | Detección de daño por visión |
| `POST /api/ai/assistant` | Asistente multi-persona (6 roles) |
| `POST /api/ai/generate-report` | Generación de reportes (5 tipos) |
| `POST /api/ai/fill-data` | Sugerencias de campos |

## ESX Export

XtMate puede exportar a formato ESX (XML) para importar directo a Xactimate.
- Endpoint: `GET /api/estimates/[id]/esx`
- Incluye: line items, categorías, cantidades, precios, totales

## Integración Robbie ↔ XtMate

### Lo que tengo (skill xtmate-estimator)
- Genera line items desde descripción de scope
- Calcula totales con O&P (20%)
- Exporta a JSON o ESX
- Usa OpenAI GPT-4o-mini

### Posibles integraciones

1. **Crear estimate via API**
   - POST scope description → xtmate-estimator → POST to XtMate API
   - Requiere: auth token, organizationId

2. **Foto → Line Items**
   - Recibir foto por WhatsApp → /api/ai/analyze-photo → line items
   
3. **Gmail → Robbie → XtMate**
   - Email de claim llega → parsear con Robbie → crear estimate en XtMate

4. **Sincronizar price lists**
   - Mantener precios BC actualizados entre mi skill y XtMate

## Notas Importantes

- **Xactimate codes**: Usar categorías estándar (DEM, WTR, DRY, FLR, etc.)
- **Units**: SF, LF, SY, EA, HR, DAY
- **Pricing**: BC Canada rates
- **Multi-tenant**: Siempre scope por organizationId

## Próximos Pasos

- [ ] Obtener API key/token para XtMate (preguntar a JP)
- [ ] Probar crear estimate via API
- [ ] Integrar análisis de fotos
- [ ] Documentar workflow completo PM → Estimator
