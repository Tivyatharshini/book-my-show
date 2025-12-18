import stripe
import os
from flask import Flask, request, jsonify
from dotenv import load_dotenv

load_dotenv()

stripe.api_key = os.getenv('STRIPE_SECRET_KEY')

def create_payment_intent(amount, currency='inr', description='BookMyShow Booking'):
    """
    Create a payment intent for Stripe
    """
    try:
        intent = stripe.PaymentIntent.create(
            amount=int(amount * 100),  # Convert to paise
            currency=currency,
            description=description,
            metadata={'booking_source': 'bookmyshow'}
        )
        return {
            'success': True,
            'client_secret': intent.client_secret,
            'intent_id': intent.id
        }
    except stripe.error.StripeError as e:
        return {
            'success': False,
            'error': str(e)
        }

def confirm_payment(payment_intent_id):
    """
    Confirm if payment was successful
    """
    try:
        intent = stripe.PaymentIntent.retrieve(payment_intent_id)
        return {
            'success': intent.status == 'succeeded',
            'status': intent.status,
            'amount': intent.amount / 100,  # Convert from paise
            'currency': intent.currency.upper()
        }
    except stripe.error.StripeError as e:
        return {
            'success': False,
            'error': str(e)
        }

def refund_payment(payment_intent_id, amount=None):
    """
    Process refund for a payment
    """
    try:
        refund_params = {
            'payment_intent': payment_intent_id,
        }
        
        if amount:
            refund_params['amount'] = int(amount * 100)  # Convert to paise
        
        refund = stripe.Refund.create(**refund_params)
        
        return {
            'success': refund.status == 'succeeded',
            'refund_id': refund.id,
            'amount': refund.amount / 100,
            'status': refund.status
        }
    except stripe.error.StripeError as e:
        return {
            'success': False,
            'error': str(e)
        }

def handle_webhook(request):
    """
    Handle Stripe webhook events
    """
    payload = request.get_data()
    sig_header = request.headers.get('Stripe-Signature')
    
    try:
        event = stripe.Webhook.construct_event(
            payload,
            sig_header,
            os.getenv('STRIPE_WEBHOOK_SECRET')
        )
    except ValueError:
        return {'error': 'Invalid payload'}, 400
    except stripe.error.SignatureVerificationError:
        return {'error': 'Invalid signature'}, 400
    
    # Handle events
    if event['type'] == 'payment_intent.succeeded':
        payment_intent = event['data']['object']
        # Update booking status in database
        print(f"Payment succeeded: {payment_intent['id']}")
    
    elif event['type'] == 'payment_intent.payment_failed':
        payment_intent = event['data']['object']
        # Update booking status in database
        print(f"Payment failed: {payment_intent['id']}")
    
    elif event['type'] == 'charge.refunded':
        charge = event['data']['object']
        # Update refund status in database
        print(f"Charge refunded: {charge['id']}")
    
    return {'status': 'success'}, 200
