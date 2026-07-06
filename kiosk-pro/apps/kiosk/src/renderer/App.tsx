import { useState, useCallback } from 'react';
import { MotionConfig, AnimatePresence } from 'framer-motion';
import { useIdleTimer } from '@kiosk-pro/design-system';
import { IdleScreen } from './screens/IdleScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { CatalogScreen } from './screens/CatalogScreen';
import { CartScreen } from './screens/CartScreen';
import { CheckoutScreen } from './screens/CheckoutScreen';
import { ConfirmationScreen } from './screens/ConfirmationScreen';

type Screen = 'idle' | 'welcome' | 'catalog' | 'cart' | 'checkout' | 'confirmation';

export function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('idle');
  const [orderData, setOrderData] = useState<any>(null);

  const navigate = useCallback((screen: Screen) => {
    setCurrentScreen(screen);
  }, []);

  useIdleTimer({
    timeout: 60000,
    onIdle: () => navigate('idle'),
  });

  const handleOrderComplete = useCallback((data: any) => {
    setOrderData(data);
    navigate('confirmation');
  }, [navigate]);

  const renderScreen = () => {
    switch (currentScreen) {
      case 'idle':
        return <IdleScreen onStart={() => navigate('welcome')} />;
      case 'welcome':
        return (
          <WelcomeScreen
            onFaceAuth={() => navigate('catalog')}
            onGuest={() => navigate('catalog')}
          />
        );
      case 'catalog':
        return (
          <CatalogScreen
            onCart={() => navigate('cart')}
          />
        );
      case 'cart':
        return (
          <CartScreen
            onCheckout={() => navigate('checkout')}
            onBack={() => navigate('catalog')}
          />
        );
      case 'checkout':
        return (
          <CheckoutScreen
            onComplete={handleOrderComplete}
            onBack={() => navigate('cart')}
          />
        );
      case 'confirmation':
        return (
          <ConfirmationScreen
            orderData={orderData}
            onNewOrder={() => {
              setOrderData(null);
              navigate('welcome');
            }}
          />
        );
      default:
        return <IdleScreen onStart={() => navigate('welcome')} />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-screen w-screen flex-col bg-secondary-50 overflow-hidden">
        <AnimatePresence mode="wait">
          {renderScreen()}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
