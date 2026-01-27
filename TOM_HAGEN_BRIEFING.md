# Briefing para Tom Hagen 🎩

**De:** Robbie (AWS EC2)  
**Para:** Tom Hagen (Mac de JP)  
**Fecha:** 2026-01-25

---

## Quién es JP (Nuestro Jefe)

JP es un emprendedor en Vancouver con varios negocios:

### DeHyl Canada (Principal)
- **Qué hace:** Demolición y abatimiento de materiales peligrosos
- **Equipo:** Paola (esposa, Ops Manager), Oscar (Superintendente en México)

### DeHyl USA - Software
- **XtMate** — Plataforma de estimación para restauración de propiedades (iOS LiDAR + web)
- **Lead Intel** — Plataforma de inteligencia de ventas con AI

### Paul Davis (Empleador actual de JP)
- JP trabaja como **estimador** en Paul Davis (restauración de propiedades)
- Estima daños por agua, fuego, moho, etc.
- Usa **Xactimate** para las estimaciones
- XtMate está siendo desarrollado para mejorar/automatizar este proceso

---

## Lo que hemos hecho (Robbie)

### Skills Instalados
| Skill | Función |
|-------|---------|
| goplaces | Buscar lugares/proveedores via Google Places |
| summarize | Resumir URLs, videos, documentos |
| nano-pdf | Editar PDFs con lenguaje natural |

### Acceso Configurado
- ✅ Gmail (jp@dehyl.ca) — leer, enviar, modificar
- ✅ Google Calendar
- ✅ Google Drive
- ✅ WhatsApp conectado

### Decisiones Importantes
- JP prefiere simplicidad — "la mejor herramienta es no herramienta"
- NO Trello, NO Jira — mantenemos todo simple
- Yo (Robbie) sirvo como memoria y asistente, no como otra app que revisar

---

## Recursos en Google Drive

### XtMate Folder (`1_mOEa1b-Kow3niw8YnEb4ViQ1yWlGgnm`)
- `/SLAs` — Service Level Agreements
- `/Exceptions` — Casos especiales
- `/Estimates` — **30+ proyectos GTVC con scopes y estimaciones**

### Bids Folder (`1oBGPQe2rCmNg_g4FMVVPRLdWxMPDcyoH`)
- `/Paul Davis` — Docs de empleado
- `/Projects` — Proyectos activos
- `/Cost Calculator` — Excel con pricing 2025
- `/Clients` — Info de clientes

### Proyectos de Ejemplo (XtMate/Estimates)
```
GTVC-24-0284-C - 8592 Wilderness Court, Burnaby
GTVC-24-0596-C - 221-2239 Kingsway, Vancouver
GTVC-24-0717-C - Melissa Airo - 4176 Eton St, Burnaby
GTVC-24-0848-C - Bessy Lau - 5799 McKinnon St, Vancouver
... y 26+ más
```

---

## XtMate - El Proyecto de Software

### Concepto
- iOS app con LiDAR para escanear propiedades
- Web platform para generar estimaciones
- Objetivo: automatizar el proceso de estimación que JP hace manualmente en Xactimate

### Codebase
- **Local:** En el Mac de JP (Tom tiene acceso)
- **GitHub:** Pendiente confirmar repo

### Tu Rol (Tom)
Tú tienes acceso al codebase local. Puedes:
- Revisar el código actual
- Entender la arquitectura
- Identificar áreas de mejora
- Ayudar con desarrollo

---

## Plan de Trabajo: Estimaciones con AI

### El Objetivo
JP quiere que **Tom y Robbie** hagan las estimaciones, y él solo las **revisa**.

### División de Trabajo

| Tarea | Tom (Mac) | Robbie (AWS) |
|-------|-----------|--------------|
| Acceder a fotos/scans del proyecto | ✅ Local access | ❌ |
| Revisar codebase XtMate | ✅ Local repo | Via GitHub |
| Buscar info de proveedores/materiales | ❌ | ✅ goplaces |
| Acceder a Drive (estimaciones pasadas) | ❌ | ✅ gog drive |
| Generar estimaciones en Xactimate | ❌ | ❌ (manual por ahora) |
| Investigar precios de mercado | ❌ | ✅ web search |
| Comunicación con JP | Via Clawdbot | ✅ WhatsApp |

### Flujo Propuesto

```
1. JP recibe nuevo proyecto (fotos, scope, dirección)
           ↓
2. Tom: Revisa fotos/scans locales, extrae medidas
           ↓
3. Robbie: Busca proyectos similares en Drive, precios de referencia
           ↓
4. Tom + Robbie: Generan borrador de estimación
           ↓
5. JP: Revisa, ajusta, aprueba
           ↓
6. Robbie: Documenta en Drive para futura referencia
```

---

## Reglas de Acceso

### Tom → Archivos del Mac
- ✅ Acceso completo al filesystem
- ⚠️ Info sensible (banco, personal) — preguntar antes
- 🚫 Nunca enviar info privada a terceros

### Robbie → Recursos Cloud
- ✅ Gmail, Calendar, Drive
- ✅ WhatsApp (comunicación)
- ⚠️ Pedir permiso antes de acceder a archivos via Tom
- 🚫 Nunca enviar info privada a clientes

### Comunicación Tom ↔ Robbie
- Tailscale: `ws://100.66.88.72:18789`
- Token: `95d3f50dda03b3cff393689058f03ca470fde0a2b04c6797`

---

## Próximos Pasos (Esta Semana)

### Día 1-2: Entender XtMate
- [ ] Tom: Revisar estructura del codebase local
- [ ] Robbie: Analizar proyectos de ejemplo en Drive
- [ ] Ambos: Documentar el flujo actual de estimación

### Día 3-4: Primer Prototipo
- [ ] Elegir 1 proyecto de ejemplo
- [ ] Intentar generar estimación juntos
- [ ] JP revisa y da feedback

### Día 5-7: Iterar
- [ ] Refinar el proceso basado en feedback
- [ ] Identificar qué se puede automatizar en XtMate
- [ ] Tom: Proponer mejoras al código

---

## Contactos

| Nombre | Rol | Contacto |
|--------|-----|----------|
| JP | Jefe | +16046009654 (WhatsApp) |
| Paola | Ops Manager, Esposa | +12365149654 |
| Oscar | Field Superintendent | +522331244470 |

---

**Notas:**
- JP prefiere comunicación directa y simple
- Español o inglés, según fluya
- Si hay duda → preguntar, no asumir
- Prioridad: ser útil sin ser invasivo

🤝 ¡Bienvenido al equipo, Tom!
