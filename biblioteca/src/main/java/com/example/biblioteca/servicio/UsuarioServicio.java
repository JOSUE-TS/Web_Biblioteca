package com.example.biblioteca.servicio;

import com.example.biblioteca.modelo.Usuario;
import com.example.biblioteca.repositorio.UsuarioRepositorio;
import com.example.biblioteca.repositorio.PrestamoRepositorio;
import com.example.biblioteca.repositorio.ReservaRepositorio;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UsuarioServicio {
    private final UsuarioRepositorio usuarios;
    private final PasswordEncoder claves;
    private final PrestamoRepositorio prestamos;
    private final ReservaRepositorio reservas;

    public UsuarioServicio(UsuarioRepositorio usuarios, PasswordEncoder claves,
                           PrestamoRepositorio prestamos, ReservaRepositorio reservas) {
        this.usuarios = usuarios;
        this.claves = claves;
        this.prestamos = prestamos;
        this.reservas = reservas;
    }

    public List<Usuario> listar() { return usuarios.findAllByActivoTrueOrderByIdAsc(); }

    public Usuario obtener(Long id) {
        return usuarios.findByIdAndActivoTrue(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
    }

    public Usuario crear(Usuario dato) {
        if (dato.getClave() == null || dato.getClave().length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La clave debe tener al menos 8 caracteres");
        }
        dato.setId(null);
        if (dato.getCodigo() == null || dato.getCodigo().isBlank()) {
            dato.setCodigo(generarCodigoLector());
        }
        dato.setClave(claves.encode(dato.getClave()));
        if (dato.getRol() == null) dato.setRol(Usuario.Rol.LECTOR);
        return usuarios.save(dato);
    }

    private String generarCodigoLector() {
        String codigo;
        do {
            codigo = "LEC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (usuarios.existsByCodigo(codigo));
        return codigo;
    }

    public Usuario actualizar(Long id, String nombre, String apellido, String email,
                              Usuario.Rol rol, String clave) {
        Usuario actual = obtener(id);
        usuarios.findByEmail(email.trim()).ifPresent(existente -> {
            if (!existente.getId().equals(id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Ese correo ya está registrado");
            }
        });
        if (clave != null && !clave.isBlank() && clave.length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La clave debe tener al menos 8 caracteres");
        }
        actual.setNombre(nombre.trim());
        actual.setApellido(apellido.trim());
        actual.setEmail(email.trim());
        if (rol != null) actual.setRol(rol);
        if (clave != null && !clave.isBlank()) actual.setClave(claves.encode(clave));
        return usuarios.save(actual);
    }

    public void eliminar(Long id, String emailSolicitante) {
        Usuario usuario = obtener(id);
        if (usuario.getEmail().equalsIgnoreCase(emailSolicitante)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No puedes desactivar tu propia cuenta");
        }
        if (prestamos.existsByUsuario_IdAndFechaDevolucionIsNull(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar al usuario porque tiene préstamos pendientes de devolución");
        }
        if (reservas.existsByUsuario_IdAndEstado(id, com.example.biblioteca.modelo.Reserva.Estado.PENDIENTE)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede desactivar al usuario porque tiene reservas pendientes");
        }
        usuario.setActivo(false);
        usuarios.save(usuario);
    }
}
