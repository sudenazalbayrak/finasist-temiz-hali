import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button, EmptyState, Modal, Table, Toast } from './ui';

describe('Temel bileşenler', () => {
  it('düğme ve boş durum kullanıcının eylemini gösterir', () => {
    const onClick = vi.fn();
    render(
      <div>
        <Button onClick={onClick}>Gider ekle</Button>
        <EmptyState
          title="Henüz işlem yok"
          description="İlk işleminizi ekleyin."
          action={<Button>İşlem ekle</Button>}
        />
      </div>,
    );

    screen.getByRole('button', { name: 'Gider ekle' }).click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByText('Henüz işlem yok')).toBeInTheDocument();
  });

  it('pencere kapat düğmesi kapanma olayını çağırır', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Modal open title="Silme onayı" onClose={onClose}>
        <Button>Vazgeç</Button>
      </Modal>,
    );

    await user.click(screen.getByRole('button', { name: 'Pencereyi kapat' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('tablo başlığı ve bildirim mesajı erişilebilir metin sağlar', () => {
    render(
      <div>
        <Table
          caption="Son işlemler"
          headers={['Açıklama', 'Tutar']}
          rows={[['Market', '250,00 ₺']]}
        />
        <Toast message="Gider kaydedildi" />
      </div>,
    );

    expect(screen.getByRole('table', { name: 'Son işlemler' })).toBeInTheDocument();
    expect(screen.getByText('Gider kaydedildi')).toBeInTheDocument();
  });
});
