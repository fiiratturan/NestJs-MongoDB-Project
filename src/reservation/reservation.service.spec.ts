import { Test } from '@nestjs/testing';
import { ReservationService } from './reservation.service';
import { ReservationRepository } from './reservation.repository';
import { CustomException } from 'src/exceptions/custom-exception';
import { ErrorCodes } from 'src/exceptions/error-codes';
import { ResponseCodes } from 'src/responses/response-codes';

describe('ReservationService', () => {
  let service: ReservationService;
  let repository: Record<string, jest.Mock>;

  const startDate = new Date('2025-03-01T19:00:00Z');
  const endDate = new Date('2025-03-01T21:00:00Z');
  const dto = { restaurantId: 'rest-1', startDate, endDate, partySize: 4 };
  const reservation = { _id: 'res-1', userId: 'user-1', ...dto };

  beforeEach(async () => {
    repository = {
      findOne: jest.fn(),
      create: jest.fn(),
      findOneAndUpdate: jest.fn(),
      find: jest.fn(),
      findById: jest.fn(),
      findOneAndDelete: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReservationService,
        { provide: ReservationRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(ReservationService);
  });

  describe('createReservation', () => {
    it("çakışma yoksa rezervasyonu token sahibinin userId'siyle oluşturur", async () => {
      repository.findOne.mockResolvedValue(null);
      repository.create.mockResolvedValue(reservation);

      const result = await service.createReservation(dto, 'user-1');

      expect(repository.create).toHaveBeenCalledWith({
        ...dto,
        userId: 'user-1',
      });
      expect(result.resultCode).toBe(ResponseCodes.RESERVATION_CREATED);
      expect(result.payload).toBe(reservation);
    });

    it('çakışma kontrolünde tarih aralıklarının kesişimini sorgular', async () => {
      repository.findOne.mockResolvedValue(null);
      repository.create.mockResolvedValue(reservation);

      await service.createReservation(dto, 'user-1');

      expect(repository.findOne).toHaveBeenCalledWith({
        $or: [
          {
            startDate: { $lte: endDate },
            endDate: { $gte: startDate },
          },
        ],
      });
    });

    it('tarihler çakışıyorsa rezervasyon oluşturmaz ve RESERVATION_DATE_IS_NOT_EMPTY hatası verir', async () => {
      repository.findOne.mockResolvedValue({ _id: 'baska-rezervasyon' });

      const outcome = await service
        .createReservation(dto, 'user-1')
        .catch((err) => err);

      expect(repository.create).not.toHaveBeenCalled();
      expect(outcome).toBeInstanceOf(CustomException);
      expect(outcome.resultCode).toBe(ErrorCodes.RESERVATION_DATE_IS_NOT_EMPTY);
    });
  });

  describe('updateReservation', () => {
    it('rezervasyonu günceller', async () => {
      repository.findOneAndUpdate.mockResolvedValue(reservation);

      const update = { ...dto, userId: 'user-1', partySize: 6 };

      const result = await service.updateReservation('res-1', update);

      expect(repository.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 'res-1' },
        update,
      );
      expect(result.resultCode).toBe(ResponseCodes.RESERVATION_UPDATED);
    });

    it('rezervasyon yoksa RESERVATION_NOT_FOUND fırlatır', async () => {
      repository.findOneAndUpdate.mockResolvedValue(null);

      await expect(
        service.updateReservation('yok', { ...dto, userId: 'user-1' }),
      ).rejects.toMatchObject({ resultCode: ErrorCodes.RESERVATION_NOT_FOUND });
    });
  });

  describe('listeleme', () => {
    it('getReservations yalnızca verilen kullanıcının rezervasyonlarını sorgular', async () => {
      repository.find.mockResolvedValue([reservation]);

      const result = await service.getReservations('user-1');

      expect(repository.find).toHaveBeenCalledWith({ userId: 'user-1' });
      expect(result.payload).toEqual([reservation]);
    });

    it('getAllReservations tüm rezervasyonları döndürür', async () => {
      repository.find.mockResolvedValue([reservation]);

      const result = await service.getAllReservations();

      expect(repository.find).toHaveBeenCalledWith();
      expect(result.resultCode).toBe(ResponseCodes.RESERVATION_FOUND);
    });

    it('veritabanı hatasında RESOURCE_NOT_FOUND fırlatır', async () => {
      repository.find.mockRejectedValue(new Error('bağlantı yok'));

      await expect(service.getAllReservations()).rejects.toMatchObject({
        resultCode: ErrorCodes.RESOURCE_NOT_FOUND,
      });
    });
  });

  describe('getReservation / deleteReservation', () => {
    it('getReservation rezervasyonu döndürür', async () => {
      repository.findById.mockResolvedValue(reservation);

      const result = await service.getReservation('res-1');

      expect(result.payload).toBe(reservation);
    });

    it('getReservation rezervasyon yoksa RESERVATION_NOT_FOUND fırlatır', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.getReservation('yok')).rejects.toMatchObject({
        resultCode: ErrorCodes.RESERVATION_NOT_FOUND,
      });
    });

    it('deleteReservation silinen rezervasyonu döndürür', async () => {
      repository.findOneAndDelete.mockResolvedValue(reservation);

      const result = await service.deleteReservation('res-1');

      expect(repository.findOneAndDelete).toHaveBeenCalledWith({
        _id: 'res-1',
      });
      expect(result.resultCode).toBe(ResponseCodes.RESERVATION_DELETED);
    });

    it('deleteReservation rezervasyon yoksa RESERVATION_NOT_FOUND fırlatır', async () => {
      repository.findOneAndDelete.mockResolvedValue(null);

      await expect(service.deleteReservation('yok')).rejects.toMatchObject({
        resultCode: ErrorCodes.RESERVATION_NOT_FOUND,
      });
    });
  });
});
