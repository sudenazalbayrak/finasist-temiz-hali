'use client';

import { useState } from 'react';
import { notFound } from 'next/navigation';
import { CurrencyInput } from '@/components/currency-input';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Skeleton,
  Table,
  Textarea,
  Toast,
} from '@/components/ui';

export default function TasarimPage() {
  if (process.env.NODE_ENV !== 'development') notFound();

  const [modalOpen, setModalOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [amount, setAmount] = useState(125000);

  return (
    <main id="icerik" className="design-page">
      <header>
        <p className="welcome__eyebrow">Geliştirme vitrini</p>
        <h1>Tasarım sistemi</h1>
      </header>

      <div className="design-grid">
        <Card className="component-demo">
          <h2>Düğmeler</h2>
          <div className="component-demo__actions">
            <Button onClick={() => setToastVisible(true)}>Kaydet</Button>
            <Button variant="secondary">Vazgeç</Button>
            <Button variant="danger">Sil</Button>
          </div>
        </Card>

        <Card className="component-demo">
          <h2>Alanlar</h2>
          <Field label="Açıklama" id="description">
            <Input
              id="description"
              placeholder="Market alışverişi"
              aria-describedby="description-hint"
            />
          </Field>
          <Field label="Kategori" id="category" hint="İşleminize en uygun kategoriyi seçin.">
            <Select id="category" defaultValue="market">
              <option value="market">Market</option>
              <option value="ulasim">Ulaşım</option>
              <option value="kiracilar">Kira ve faturalar</option>
            </Select>
          </Field>
          <Field label="Not" id="note">
            <Textarea id="note" rows={3} />
          </Field>
          <Field
            label="Tutar"
            id="amount"
            hint="Tutar kuruş hassasiyetinde tutulur."
            error="Tutar 0 TL'den büyük olmalıdır."
          >
            <CurrencyInput
              id="amount"
              value={amount}
              onChange={setAmount}
              aria-invalid={amount === 0}
              aria-describedby="amount-hint amount-error"
            />
          </Field>
        </Card>

        <Card className="component-demo">
          <h2>Durumlar</h2>
          <div className="status-row">
            <Badge>Bekliyor</Badge>
            <Badge tone="success">Ödendi</Badge>
            <Badge tone="danger">Gecikti</Badge>
            <Badge tone="warning">Yaklaşıyor</Badge>
          </div>
          <Skeleton />
          <EmptyState
            title="Henüz işlem yok"
            description="İlk gelirinizi veya giderinizi ekleyerek başlayabilirsiniz."
            action={<Button>İşlem ekle</Button>}
          />
        </Card>

        <Card className="component-demo">
          <h2>Pencere ve bildirim</h2>
          <div className="component-demo__actions">
            <Button onClick={() => setModalOpen(true)}>Pencere aç</Button>
          </div>
          {toastVisible ? (
            <Toast tone="success" message="İşlem kaydedildi: 1.250,00 ₺ Market" />
          ) : null}
        </Card>

        <Card className="component-demo" style={{ gridColumn: '1 / -1' }}>
          <h2>Tablo</h2>
          <Table
            caption="Örnek işlem listesi"
            headers={['Tarih', 'Açıklama', 'Tür', 'Tutar']}
            rows={[
              ['08.12.2026', 'Maaş', '+ Gelir', '45.000,00 ₺'],
              ['09.12.2026', 'Market', '− Gider', '1.250,00 ₺'],
              ['10.12.2026', 'Ulaşım', '− Gider', '320,00 ₺'],
            ]}
          />
        </Card>
      </div>

      <Modal
        open={modalOpen}
        title="İşlem ekle"
        description="Bu örnek pencere klavye ile kapatılabilir."
        onClose={() => setModalOpen(false)}
      >
        <div className="component-demo__actions">
          <Button onClick={() => setModalOpen(false)}>Kaydet</Button>
          <Button variant="secondary" onClick={() => setModalOpen(false)}>
            Vazgeç
          </Button>
        </div>
      </Modal>
    </main>
  );
}
