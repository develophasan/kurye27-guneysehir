# Kurye 27: Güneyşehir'de Uzun Bir Gece

Three.js ile yazılmış üçüncü şahıs aksiyon oyunu. Gaziantep Güneyşehir'in gerçek yolları, arazisi ve blok yerleşimi üzerinde geçer. Kişiler ve olaylar kurmacadır.

## Çalıştırma

Derleme adımı yok. Klasörü bir yerel sunucuyla açın:

```bash
python3 -m http.server 8130
```

Sonra `http://localhost:8130` adresine gidin. Three.js ve yazı tipleri internetten yüklenir.

## Dosyalar

- `index.html`: sayfa ve arayüz
- `js/world.js`: arazi, yollar, bloklar, çarpışma, rota
- `js/actors.js`: karakterler, motor, düşmanlar, efektler
- `js/game.js`: oyun döngüsü, kamera, HUD
- `js/missions.js`: bölümler ve diyaloglar
- `js/audio.js`: ses ve müzik
- `data/map.json`: harita verisi
- `araclar/`: harita üretim betikleri (girdi verileri depoda yok) ve otomatik test sürücüsü

## Harita kaynakları

- Yollar ve bir kısım bina: © OpenStreetMap katkıcıları, [ODbL](https://www.openstreetmap.org/copyright)
- Yükseklik: Mapzen Terrain Tiles
- Diğer bloklar uydu ve sokak görüntüsü incelenerek çıkarıldı. Kat sayıları tahminidir, bazı bölge adları oyuna özgüdür.
