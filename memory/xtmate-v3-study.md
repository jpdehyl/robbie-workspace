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

---

## ESX Generator Deep Dive

### Estructura XML Completa
```xml
<Xactimate version="28">
  <Project>
    <ProjectInfo>
      <ProjectName>
      <ClaimNumber>
      <PolicyNumber>
      <DateOfLoss>
      <DateCreated>
      <DateModified>
    </ProjectInfo>
    <InsuredInfo>
      <Name>, <Phone>, <Email>
      <Address> (Street, City, State, Zip)
    </InsuredInfo>
    <AdjusterInfo>
      <Name>, <Phone>, <Email>
    </AdjusterInfo>
    <Estimate>
      <TotalAmount>
      <Levels>
        <Level name="First Floor">
          <Room name="Kitchen" category="KIT">
            <Dimensions>
              <SquareFeet>
              <PerimeterLF>
              <WallSF>
              <CeilingSF>
              <HeightFT>
            </Dimensions>
            <LineItems>
              <LineItem>
                <Selector>DRW>RMV</Selector>
                <Description>R&R Drywall 1/2"</Description>
                <Quantity>50.00</Quantity>
                <Unit>SF</Unit>
                <UnitPrice>2.50</UnitPrice>
                <Total>125.00</Total>
                <Category>DRW</Category>
              </LineItem>
            </LineItems>
          </Room>
        </Level>
      </Levels>
    </Estimate>
    <Photos> (opcional)
  </Project>
</Xactimate>
```

### Diferencias con mi skill xtmate-estimator

| Feature | Mi Skill | XtMate v3 |
|---------|----------|-----------|
| Levels/Floors | ❌ | ✅ |
| Rooms | ❌ | ✅ |
| Dimensions | ❌ | ✅ (SF, perimeter, wall, ceiling, height) |
| Photos | ❌ | ✅ |
| Insured Info | ❌ | ✅ |
| Adjuster Info | ❌ | ✅ |
| Claim/Policy # | ❌ | ✅ |
| Selector codes | Básico | Completo (DRW>RMV format) |

### Mejora Potencial para mi Skill
Mi skill es bueno para:
- Quick estimates desde descripción de scope
- Generar line items rápido
- Calcular totales con O&P

XtMate es mejor para:
- Estimates completos con rooms/levels
- Tracking de fotos y documentación
- Workflow con PM/Estimator
- Export ESX completo para Xactimate

**Conclusión:** Mi skill complementa XtMate, no lo reemplaza. Puedo generar line items rápido y luego importarlos a XtMate para el ESX completo.

---

## AI Endpoints Analysis

### /api/ai/suggest-scope
- Input: jobType (insurance/private), propertyAddress, estimateName
- Output: 5-10 scope suggestions con category, item, description, quantity, unit
- Model: Claude Sonnet 4.5
- Uso: Cuando se crea un estimate nuevo

### /api/ai/analyze-photo
- Input: photoUrl, jobType, roomCategory, propertyType, existingContext
- Output: 
  - summary: descripción general del daño
  - damageAssessments: tipo, severidad, área, descripción
  - suggestedScopes: line items con selector, quantity, unit, priority
  - confidence: 0-1
- Model: Claude Sonnet 4.5 (vision)
- Uso: Analizar fotos de daño para generar scope automáticamente

---

## Database Schema Key Tables

### estimates
```typescript
{
  id, userId, name, status, jobType,
  projectNumber, projectType, scopes,
  organizationId,
  propertyAddress, propertyCity, propertyState, propertyZip,
  claimNumber, policyNumber, carrierId,
  workflowStatus, assignedPmId, assignedEstimatorId,
  insuredName, insuredPhone, insuredEmail,
  adjusterName, adjusterPhone, adjusterEmail,
  dateOfLoss, createdAt, updatedAt
}
```

### line_items
```typescript
{
  id, estimateId, roomId, annotationId,
  category,      // WTR, DRY, DEM, DRW, FLR, PNT, CLN
  selector,      // Xactimate code (e.g., "DRW>RMV")
  description,
  quantity, unit, unitPrice, total,
  source,        // manual, ai_generated, template
  aiConfidence,
  verified,
  order, createdAt, updatedAt
}
```

### photos
```typescript
{
  id, estimateId, roomId, annotationId,
  url, thumbnailUrl, filename, mimeType, sizeBytes,
  photoType,     // BEFORE, DURING, AFTER, DAMAGE, EQUIPMENT, OVERVIEW
  caption,
  takenAt, latitude, longitude,
  order, createdAt
}
```

### Project Types
| Code | Label | Description |
|------|-------|-------------|
| E | Emergency | Insurance emergency (water mitigation, board-up) |
| R | Repairs | Insurance repairs/reconstruction |
| P | Private Repairs | Non-insurance repairs |
| A | Private Emergency | Non-insurance emergency |
| C | Contents | Personal property |
| Z | Full Service | E+R+C combined |
