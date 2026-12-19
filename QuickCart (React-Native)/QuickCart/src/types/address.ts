export type AddressType = "HOME" | "OFFICE" | "OTHER";

export type Address = {
  id: number;
  recipientName: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  pinCode: string;
  addressType: AddressType;
  defaultAddress: boolean;
};

export type AddressRequest = {
  recipientName: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pinCode: string;
  addressType: AddressType;
  defaultAddress: boolean;
};
