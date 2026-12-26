package com.moneto.security;

import com.moneto.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    public UserDetailsServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public AuthenticatedUser loadUserByUsername(String email) {
        return userRepository.findByEmail(email)
                .map(user -> new AuthenticatedUser(user.getEmail(), user.getPassword(), user.getTokenVersion()))
                .orElseThrow(() -> new UsernameNotFoundException("Usuário não encontrado"));
    }
}
