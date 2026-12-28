import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomeWelcome } from '@/components/home-welcome';

describe('Korumalı ana sayfa içeriği', () => {
  it('giriş yapmış kullanıcının adını ve e-posta adresini gösterir', () => {
    render(<HomeWelcome name="Ada" email="ada@example.com"><button>Çıkış yap</button></HomeWelcome>);

    expect(screen.getByRole('heading', { name: 'Hoş geldiniz, Ada' })).toBeInTheDocument();
    expect(screen.getByText('Hesap e-postası: ada@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Çıkış yap' })).toBeInTheDocument();
  });
});
