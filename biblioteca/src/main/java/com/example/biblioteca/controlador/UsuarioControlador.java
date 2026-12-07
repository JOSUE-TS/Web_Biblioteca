package com.example.biblioteca.controlador;

import com.example.biblioteca.servicio.UsuarioServicio;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import com.example.biblioteca.modelo.Usuario;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/usuarios")
public class UsuarioControlador {
    private final UsuarioServicio servicio;
    public UsuarioControlador(UsuarioServicio servicio) { this.servicio = servicio; }

    public record ActualizarUsuario(@NotBlank String nombre, @NotBlank String apellido,
                                    @Email @NotBlank String email, Usuario.Rol rol, String clave) { }

    @GetMapping
    public List<Usuario> listar() { return servicio.listar(); }
    @GetMapping("/{id}")
    public Usuario obtener(@PathVariable Long id) { return servicio.obtener(id); }
    @PostMapping
    public Usuario crear(@Valid @RequestBody Usuario dato) { return servicio.crear(dato); }
    @PutMapping("/{id}")
    public Usuario actualizar(@PathVariable Long id, @Valid @RequestBody ActualizarUsuario dato) {
        return servicio.actualizar(id, dato.nombre(), dato.apellido(), dato.email(), dato.rol(), dato.clave());
    }
    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id, Principal principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "No autorizado");
        servicio.eliminar(id, principal.getName());
    }
}
