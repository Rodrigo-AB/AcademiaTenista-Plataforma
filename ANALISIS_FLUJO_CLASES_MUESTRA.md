# 📋 ANÁLISIS DEL FLUJO DE CLASES MUESTRA

## 🎯 PREGUNTA
¿Existe un formulario donde el alumno puede seleccionar en qué academia programar su clase muestra?

---

## ✅ RESPUESTA

**SÍ existe, pero con limitaciones:**

### 1. **Página Pública de Agendado** (`sampleclass.js`)

**Ubicación:** `tenistaweb/src/screens/sampleclass.js`  
**URL:** `https://tenistapp2000.web.app/tenista/clasesmuestra/`

#### Funcionalidad Actual:
- ✅ El alumno ingresa sus datos (nombre, correo, teléfono, edad, nivel)
- ✅ Al buscar, muestra clases de **2 academias hardcodeadas**:
  - `"acatenista@gmail.com"` → **Tenista Lindavista**
  - `"tenistapp@gmail.com"` → **Tenista Tepeyac**
- ✅ Muestra las clases de **ambas academias** en la misma página
- ✅ El alumno puede seleccionar una clase de cualquiera de las dos academias
- ⚠️ **NO hay un selector de academias** - Solo busca en estas 2 academias fijas
- ⚠️ Hay un botón **"BUSCAR EN OTRO CENTRO"** (línea 833) pero **NO está implementado**

#### Código Relevante:
```411:444:tenistaweb/src/screens/sampleclass.js
await getDoc(doc(db, "Academias", "acatenista@gmail.com")).then(async academia => {
    direcciones.push(academia.data().direccion_academia)
    await getDocs(query(collection(academia.ref, "Clases"), where("categoria", "in", cathegories), where("nivel", "==", level), where("isGroup", "==", true))).then(clases => {
        // ... procesa clases de Lindavista
    })
})

await getDoc(doc(db, "Academias", "tenistapp@gmail.com")).then(async academia => {
    direcciones.push(academia.data().direccion_academia)
    await getDocs(query(collection(academia.ref, "Clases"), where("categoria", "in", cathegories), where("nivel", "==", level), where("isGroup", "==", true))).then(clases => {
        // ... procesa clases de Tepeyac
    })
})
```

---

### 2. **Componente de Selección de Academias** (`academias.js`)

**Ubicación:** `tenistaweb/src/components/academias.js`  
**Uso:** Se utiliza para **REAGENDAR** clases muestra (no para el agendado inicial)

#### Funcionalidad:
- ✅ Permite seleccionar entre **TODAS las academias** del sistema
- ✅ Después de seleccionar academia, muestra las clases disponibles
- ✅ Permite cambiar la academia de una clase muestra ya agendada

#### Código Relevante:
```350:378:tenistaweb/src/components/academias.js
{
    variables.selector === false ?
        variables.academias.map((v, i) => {
            return (
                <div className='player' onClick={() => {
                    searchClasses(v)
                }}>
                    <p style={{
                        fontFamily: fontType.text,
                        fontWeight: "bold"
                    }}>{v.nombre_academia}</p>
                </div>
            )
        })
    :
        // Muestra clases de la academia seleccionada
}
```

---

### 3. **Página de Administración** (`clasesmuestra.js`)

**Ubicación:** `tenistaweb/src/screens/clasesmuestra.js`  
**Uso:** Gestión de clases muestra por administradores

#### Funcionalidad:
- ✅ Muestra clases muestra agendadas
- ✅ Tiene botón **"REAGENDAR"** que abre el componente `Academias`
- ✅ Permite cambiar la academia de una clase muestra existente

#### Código Relevante:
```683:685:tenistaweb/src/screens/clasesmuestra.js
<button onClick={() => changeAcademy(v.id, 1, i, v)}>
    REAGENDAR
</button>
```

---

## 📊 RESUMEN DEL FLUJO

### Flujo Actual (Agendado Inicial):
```
Alumno → sampleclass.js
    ↓
Ingresa datos (nombre, correo, teléfono, edad, nivel)
    ↓
Busca clases
    ↓
Sistema busca en 2 academias hardcodeadas:
    - acatenista@gmail.com (Lindavista)
    - tenistapp@gmail.com (Tepeyac)
    ↓
Muestra clases de AMBAS academias
    ↓
Alumno selecciona clase y fecha
    ↓
Reserva clase muestra
```

### Flujo de Reagendado:
```
Administrador → clasesmuestra.js
    ↓
Selecciona clase muestra agendada
    ↓
Hace clic en "REAGENDAR"
    ↓
Se abre componente Academias
    ↓
Selecciona nueva academia (de TODAS disponibles)
    ↓
Selecciona nueva clase
    ↓
Actualiza clase muestra
```

---

## ⚠️ LIMITACIONES ENCONTRADAS

### 1. **Página Pública (`sampleclass.js`)**
- ❌ Solo busca en 2 academias hardcodeadas
- ❌ No hay selector de academias
- ❌ Botón "BUSCAR EN OTRO CENTRO" no implementado
- ⚠️ Si hay más academias, no aparecen en la búsqueda

### 2. **Componente `Academias`**
- ✅ Funciona correctamente para reagendado
- ✅ Permite seleccionar entre todas las academias
- ⚠️ Solo se usa para reagendado, no para agendado inicial

---

## 💡 RECOMENDACIONES

### Para Mejorar el Flujo:

1. **Agregar selector de academias en `sampleclass.js`:**
   - Obtener todas las academias dinámicamente
   - Permitir al alumno seleccionar academia antes de buscar clases
   - O mostrar todas las academias con sus clases disponibles

2. **Implementar botón "BUSCAR EN OTRO CENTRO":**
   - El botón existe pero no hace nada
   - Debería permitir buscar en otras academias

3. **Unificar el componente `Academias`:**
   - Usar el mismo componente tanto para agendado inicial como para reagendado
   - Evitar duplicación de código

---

## 📝 CONCLUSIÓN

**SÍ existe funcionalidad para seleccionar academia, pero:**

- ✅ **Para reagendado:** Funciona perfectamente con selector de todas las academias
- ⚠️ **Para agendado inicial:** Solo muestra 2 academias hardcodeadas, sin selector
- ⚠️ **Mejora necesaria:** Implementar selector de academias en la página pública de agendado

---

## 🔍 ARCHIVOS RELEVANTES

1. **`tenistaweb/src/screens/sampleclass.js`** - Página pública de agendado
2. **`tenistaweb/src/components/academias.js`** - Componente de selección de academias
3. **`tenistaweb/src/screens/clasesmuestra.js`** - Página de administración
4. **`tenistaweb/src/screens/inscriptionFormMuestra.js`** - Formulario de inscripción final

---

**Estado:** Funcional pero limitado - Necesita mejoras para soportar todas las academias dinámicamente.

