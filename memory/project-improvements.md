# Project Improvement Opportunities

*Revisado: 2026-01-27*

## 1. DeHyl Financials

**Status:** Phase 1 MVP complete, not deployed
**URL:** https://dehyl-financials.vercel.app (pendiente)
**Repo:** github.com/jpdehyl/dehyl-financials

### Quick Wins
- [ ] **Deploy to Vercel** - Ya está listo, solo falta push
- [ ] **Probar OAuth con credenciales reales** - QB + Google Drive

### JSON-Render Integration (12 User Stories)
La siguiente fase grande es integrar `json-render` para dashboards dinámicos:
- US-001: Demo page para json-render
- US-002: JSON editor para testing
- US-003: Integrar en dashboard principal
- US-004 a US-012: APIs, layouts dinámicos, AI integration

### Missing Features
- [ ] Mobile optimization (testing en iPhone)
- [ ] Export features (PDF, CSV)
- [ ] Auto-suggest invoice matching (conectar matcher a UI)

---

## 2. XtMate v3

**Status:** Mature, sprints M1-M12 complete
**URL:** https://xtmate-v3.vercel.app
**Repo:** github.com/jpdehyl/xtmate-v3

### Planned Features (from CLAUDE.md)
| Stage | Feature | Priority |
|-------|---------|----------|
| 7 | Templates System | P1 |
| 8 | Room Management Enhancements | P3 |
| 9 | ESX Import | P2 |
| 13 | Work Orders | P2 |
| 14 | Real-time Collaboration | P4 |

### Improvement Ideas
- [ ] **Templates System** - Pre-built estimate templates por tipo de daño
- [ ] **ESX Import** - Importar estimates de Xactimate
- [ ] **Robbie Integration** - API para crear estimates desde WhatsApp

---

## 3. HawkRidgeSales (Lead Intel)

**Status:** Unknown (no local repo)
**PRD:** En Google Drive (lead-intel-prd.pdf)

### Para investigar
- [ ] Clonar repo (si existe en GitHub)
- [ ] Revisar estado actual de desarrollo
- [ ] Identificar oportunidades de mejora

---

## Recomendación

**Prioridad 1:** Deploy dehyl-financials a Vercel
**Prioridad 2:** Empezar US-001 (JSON-Render demo page)
**Prioridad 3:** Templates System para XtMate

¿Por cuál empiezo?
