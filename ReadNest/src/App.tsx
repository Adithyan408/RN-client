import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import { store } from './app/store';
import { UIProvider } from './context/UIContext';

function App() {
  return (
    <Provider store={store}>
      <UIProvider>
        <RouterProvider router={router} />
      </UIProvider>
    </Provider>
  );
}

export default App;
