package com.example.biblioteca.repositorio;

import com.example.biblioteca.modelo.Usuario;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepositorio extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmail(String email);
    Optional<Usuario> findByEmailAndActivoTrue(String email);
    Optional<Usuario> findByIdAndActivoTrue(Long id);
    List<Usuario> findAllByActivoTrueOrderByIdAsc();
    boolean existsByCodigo(String codigo);
}
