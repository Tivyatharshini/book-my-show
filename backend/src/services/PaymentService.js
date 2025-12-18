const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Payment = require('../models/Payment');

class PaymentService {
  /**
   * Create payment intent
   */
  static async createPaymentIntent(bookingId, amount, currency = 'inr') {
    try {
      const intent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to paise
        currency,
        description: `BookMyShow Booking - ${bookingId}`,
        metadata: {
          bookingId,
          platform: 'bookmyshow',
        },
      });

      return {
        success: true,
        clientSecret: intent.client_secret,
        intentId: intent.id,
      };
    } catch (error) {
      console.error('Payment intent creation error:', error);
      throw error;
    }
  }

  /**
   * Confirm payment
   */
  static async confirmPayment(paymentIntentId) {
    try {
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId);

      return {
        success: intent.status === 'succeeded',
        status: intent.status,
        amount: intent.amount / 100,
        currency: intent.currency.toUpperCase(),
      };
    } catch (error) {
      console.error('Payment confirmation error:', error);
      throw error;
    }
  }

  /**
   * Process refund
   */
  static async processRefund(paymentIntentId, amount = null) {
    try {
      const refundParams = {
        payment_intent: paymentIntentId,
      };

      if (amount) {
        refundParams.amount = Math.round(amount * 100);
      }

      const refund = await stripe.refunds.create(refundParams);

      return {
        success: refund.status === 'succeeded',
        refundId: refund.id,
        amount: refund.amount / 100,
        status: refund.status,
      };
    } catch (error) {
      console.error('Refund processing error:', error);
      throw error;
    }
  }

  /**
   * Create payment record
   */
  static async createPaymentRecord(paymentData) {
    try {
      const payment = new Payment({
        bookingId: paymentData.bookingId,
        userId: paymentData.userId,
        amount: paymentData.amount,
        currency: paymentData.currency || 'INR',
        paymentMethod: paymentData.paymentMethod,
        paymentGateway: 'stripe',
        transactionId: paymentData.transactionId,
        status: 'processing',
        cardDetails: paymentData.cardDetails,
      });

      await payment.save();
      return payment;
    } catch (error) {
      console.error('Payment record creation error:', error);
      throw error;
    }
  }

  /**
   * Update payment status
   */
  static async updatePaymentStatus(paymentIntentId, status) {
    try {
      const payment = await Payment.findOneAndUpdate(
        { transactionId: paymentIntentId },
        { status },
        { new: true }
      );

      return payment;
    } catch (error) {
      console.error('Payment status update error:', error);
      throw error;
    }
  }
}

module.exports = PaymentService;
