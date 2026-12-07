package com.example.biblioteca.controlador;

import com.example.biblioteca.modelo.Multa;
import com.example.biblioteca.repositorio.UsuarioRepositorio;
import com.example.biblioteca.servicio.MultaServicio;
import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Multas y sus pagos integrados en un único módulo administrativo. */
@RestController
@RequestMapping("/multas-pagos")
public class MultaControlador {
    private final MultaServicio servicio;
    private final UsuarioRepositorio usuarios;
    public MultaControlador(MultaServicio servicio, UsuarioRepositorio usuarios) {
        this.servicio = servicio;
        this.usuarios = usuarios;
    }

    @GetMapping("/mias")
    public List<Multa> mias(Principal principal) {
        var usuario = usuarios.findByEmailAndActivoTrue(principal.getName()).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        return servicio.listarDeUsuario(usuario.getId());
    }

    @GetMapping
    public List<Multa> listar() { return servicio.listar(); }
    @GetMapping("/{id}")
    public Multa obtener(@PathVariable Long id) { return servicio.obtener(id); }
    @PutMapping("/{id}/pagar")
    public Multa pagar(@PathVariable Long id) { return servicio.pagar(id); }
}
