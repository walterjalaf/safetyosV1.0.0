# Endpoints del Backend - Industrias Xamanen

## Configuracion General

| Campo | Valor |
|-------|-------|
| Base URL Desarrollo | `http://localhost:3000/api` |
| Base URL Produccion | `https://api.xamanen.com/api` |
| Autenticacion | `Bearer Token` / `Cookie` / `Otro` |
| Formato | `JSON` |

---

## 1. Autenticacion

### POST /auth/login
**Descripcion**: Iniciar sesion

**Request Body**:
```json
{
  "email": "string",
  "password": "string"
}
```

**Response 200**:
```json
{

}
```

**Response 401**:
```json
{

}
```

---

### POST /auth/register
**Descripcion**: Registrar usuario

**Request Body**:
```json
{

}
```

**Response 201**:
```json
{

}
```

---

### POST /auth/logout
**Descripcion**: Cerrar sesion

**Headers**: `Authorization: Bearer {token}`

**Response 200**:
```json
{

}
```

---

### POST /auth/refresh-token
**Descripcion**: Renovar token

**Request Body**:
```json
{

}
```

**Response 200**:
```json
{

}
```

---

## 2. Usuarios

### GET /usuarios
**Descripcion**: Listar usuarios

**Headers**: `Authorization: Bearer {token}`

**Query Params**:
| Param | Tipo | Requerido | Descripcion |
|-------|------|-----------|-------------|
| page | number | no | Pagina |
| limit | number | no | Resultados por pagina |
| search | string | no | Busqueda por nombre/email |

**Response 200**:
```json
{

}
```

---

### GET /usuarios/:id
**Descripcion**: Obtener usuario por ID

**Response 200**:
```json
{

}
```

---

### POST /usuarios
**Descripcion**: Crear usuario

**Request Body**:
```json
{

}
```

**Response 201**:
```json
{

}
```

---

### PUT /usuarios/:id
**Descripcion**: Actualizar usuario

**Request Body**:
```json
{

}
```

**Response 200**:
```json
{

}
```

---

### DELETE /usuarios/:id
**Descripcion**: Eliminar usuario

**Response 200**:
```json
{

}
```

---

## 3. (Modulo)

### GET /ruta
**Descripcion**:

**Headers**: `Authorization: Bearer {token}`

**Query Params**:
| Param | Tipo | Requerido | Descripcion |
|-------|------|-----------|-------------|

**Response 200**:
```json
{

}
```

---

### GET /ruta/:id
**Descripcion**:

**Response 200**:
```json
{

}
```

---

### POST /ruta
**Descripcion**:

**Request Body**:
```json
{

}
```

**Response 201**:
```json
{

}
```

---

### PUT /ruta/:id
**Descripcion**:

**Request Body**:
```json
{

}
```

**Response 200**:
```json
{

}
```

---

### DELETE /ruta/:id
**Descripcion**:

**Response 200**:
```json
{

}
```

---

<!--
==============================================
INSTRUCCIONES PARA LLENAR
==============================================

1. Completa "Configuracion General" con la URL base y tipo de auth
2. Llena los JSON de request/response de cada endpoint
3. Para agregar un modulo nuevo, copia la seccion "3. (Modulo)" y renombrala
4. Si un endpoint no aplica, borralo
5. Si un endpoint tiene logica especial (paginacion, filtros, upload), describelo

EJEMPLO DE RESPONSE LLENADO:

### GET /usuarios
Response 200:
{
  "data": [
    {
      "id": 1,
      "nombre": "Juan Perez",
      "email": "juan@xamanen.com",
      "rol": "admin",
      "activo": true,
      "createdAt": "2026-01-15T10:00:00Z"
    }
  ],
  "total": 50,
  "page": 1,
  "limit": 10
}
-->
