import axios from 'axios';

import { apiUrl } from '../config';
import { useAuthStore } from '../stores/auth';

export const loginUser = async (username, password) => {
  try {
    const response = await axios.post(`${apiUrl}/auth/login`, {
      password,
      username
    });
    useAuthStore.getState().save(response.data.token, response.data.user);
    return response.data;
  } catch (error) {
    throw error.response?.data ?? error;
  }
};

export const registerUser = async (userData) => {
  const response = await axios.post(`${apiUrl}/auth/register`, userData);
  useAuthStore.getState().save(response.data.token);
  return response.data;
};

export async function getUsers() {
  const token = localStorage.getItem('token');
  return axios
    .get(`${apiUrl}/auth/users`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then((response) => response.data);
}

export const getProducts = async () => {
  try {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${apiUrl}/products`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    const products = response.data.data;

    const processedProducts = [];
    for (let i = 0; i < products.length; i++) {
      const product = products[i];

      let isCheapest = true;
      for (let j = 0; j < products.length; j++) {
        if (i !== j && products[j].price < product.price) {
          isCheapest = false;
          break;
        }
      }

      let moreExpensiveCount = 0;
      for (let j = 0; j < products.length; j++) {
        if (products[j].price > product.price) {
          moreExpensiveCount++;
        }
      }

      processedProducts.push({
        ...product,
        isCheapest,
        moreExpensiveCount
      });
    }

    return processedProducts;
  } catch (err) {
    console.error('Error fetching products:', err);
    return [];
  }
};

export const createProduct = async (productData) => {
  const token = localStorage.getItem('token');
  const response = await axios.post(`${apiUrl}/products`, productData, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

export const logout = () => {
  useAuthStore.getState().clear();
};
