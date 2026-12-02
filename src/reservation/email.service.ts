import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { ReservationService } from './reservation.service';

@Injectable()
export class EmailService {
  private transporter;
  private readonly from: string;

  constructor(
    private readonly reservation: ReservationService,
    private readonly configService: ConfigService,
  ) {
    const port = this.configService.get<number>('mail.port');
    this.from = this.configService.get<string>('mail.user');
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('mail.host'),
      port,
      secure: port === 465,
      auth: {
        user: this.from,
        pass: this.configService.get<string>('mail.pass'),
      },
    });
  }

  async sendEmail(to: string, subject: string, reservationId: string) {
    const mailOptions = {
      from: this.from,
      to: to, //buraya kullanici maili gelecek
      subject: subject,
      html: `
      <h1>Reservation Updated</h1>
      <p>Your reservation has been updated successfully.</p>
      <p>Here are the details of your reservation:</p>
      <ul>
        <li><b>Start Date: ${(await this.reservation.getReservation(reservationId)).payload.startDate}</b></li>
        <li><b>End Date: ${(await this.reservation.getReservation(reservationId)).payload.endDate}</b></li>
        <li><b>Party Size: ${(await this.reservation.getReservation(reservationId)).payload.partySize}</b></li>
      </ul>
      <p>Thank you for choosing our service!</p>
    `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent: ' + info.response);
    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  }
}
