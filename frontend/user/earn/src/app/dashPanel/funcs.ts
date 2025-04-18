"use server";
import { revalidatePath } from 'next/cache';

interface DeleteProfileResponse {
  success: boolean;
  error?: string;
}

interface Profile {
  id: string;
  name: string;
  email: string;
  // Add other profile fields as needed
}

interface GetProfilesResponse {
  success?: boolean;
  data?: Profile[];
  error?: string;
}

interface GetProfileResponse {
  success?: boolean;
  code?: number;
  data?: Profile;
  error?: string;
}

const ip = process.env.admin_panel_url;

export async function deleteProfileById(id: any, token: any): Promise<DeleteProfileResponse> {
  if (!id) {
    throw new Error('Profile ID is required');
  }

  try {
    const response = await fetch(`${ip}/admin/profile?id=${id}&valid=0`, {
      method: 'PATCH',
      headers: {
        "Content-Type": "application/json",
        "token": token
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to delete profile, response: ${await response.text()} `);
    }

    return { success: true };
  } catch (error) {
    console.error('Error deleting profile:', error);

    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'An unknown error occurred' 
    };
  }
};

export async function activateProfileById(id: any, token: any): Promise<DeleteProfileResponse> {
  if (!id) {
    throw new Error('Profile ID is required');
  }

  try {
    const response = await fetch(`${ip}/admin/profile?id=${id}&valid=1`, {
      method: 'PATCH',
      headers: {
        "Content-Type": "application/json",
        "token": token
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to delete profile, response: ${await response.text()} `);
    }

    return { success: true };
  } catch (error) {
    console.error('Error deleting profile:', error);

    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'An unknown error occurred' 
    };
  }
};

export async function getProfiles(token: any): Promise<GetProfilesResponse> {
  try {
    const response = await fetch(`${ip}/admin/profiles`, {
      method: 'GET',
      headers: {
        "Content-Type": "application/json",
        "token": token
      },
    });

    console.log("Response Code For GET Profiles: ", response.status)

    if (!response.ok) {
      throw new Error('Failed to fetch profiles');
    }

    const data = await response.json();

    //@ts-ignore
    return data;
  } catch (error) {
    console.error('Error fetching profiles:', error);

    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'An unknown error occurred' 
    };
  }
};

export async function getTransactions(token: string, date:any, offset:any, count:any): Promise<GetProfilesResponse> {
  try {
    const url = "${ip}/admin/transactions?oldest_first=1&"
    console.log(`Requesting: ${url}`); // trash
    const response = await fetch(`${url}from=${date}&offset=${offset}&count=${count}`, {
      method: 'GET',
      headers: {
        "Content-Type": "application/json",
        "token": token
      },
    });

    console.log("Response from transactions:", response); // trash ijh

    const data = await response.json();
    

    if (!response.ok) {
      throw new Error(`Failed to fetch transactions: ${response}.`);
    }

    //@ts-ignore
    return data;
  } catch (error) {
    console.error('Error fetching transactions:', error);

    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'An unknown error occurred' 
    };
  }
};

export async function getTransactionFilter(
  token: string,
  filters: any,
  oldest_first:boolean,
  offset:number,
  count:number
  
): Promise<GetProfilesResponse> {

  try {
    // Build query parameters dynamically
    const queryParams: Record<string, any> = {};

    // console.log("Token is: ", token); // trash printout
    
    if (filters.user_id !== undefined) queryParams.user_id = filters.user_id;
    if (filters.kind !== undefined) queryParams.kind = filters.kind;
    if (filters.time_start !==  undefined) queryParams.from = filters.time_start;
    if (filters.time_end !==  undefined) queryParams.to = filters.time_end;
    if (filters.variant !== undefined) queryParams.apply_to_date = filters.variant;

    console.log('Filters:', filters)
    // Convert query parameters to a query string
    const queryString = new URLSearchParams(queryParams).toString();
    const url = `${ip}/admin/transactions?${queryString}&oldest_first=${oldest_first}&offset=${offset}&count=${count}`
    console.log(`getTransactionFilter: ${url}`); // trash

    // Make the request
    const response = await fetch(`${url}`, {
      method: 'GET',
      headers: {
        "Content-Type": "application/json",
        "token": token
      },
    });

    const data = await response.json();
    // console.log("Filtered Transaction filter: ", data);

    if (!response.ok) {
      throw new Error(`Failed to fetch filtered transactions: ${response.statusText}.`);
    }

    return data;
  } catch (error) {
    console.error('Error filtered transactions:', error);
    throw new Error(`Failed to fetch filtered transactions: Unknown error.` + error);
  }
}


export async function getProfileById(id: any): Promise<GetProfileResponse> {
  if (!id) {
    throw new Error('Profile ID is required');
  }

  try {
    const response = await fetch(`${ip}/admin/profile?id=${id}`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error('Failed to fetch profile');
    }

    const data: Profile = await response.json();

    return { success: true, data };
  } catch (error) {
    console.error('Error fetching profile:', error);

    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'An unknown error occurred' 
    };
  }
};

export async function getProfileStakeById(token: any,id: any): Promise<GetProfileResponse> {
  if (!id) {
    throw new Error('Profile ID is required');
  }

  try {
    const response = await fetch(`${ip}/user/main?user_id=${id}`, {
      method: 'GET',
      headers: {
        "Content-Type": "application/json",
        "token": token
      },
    });

    console.log("Main Users Status Code: ", response.status);
    var code1 = response.status;

    const data = await response.json();

    if (!response.ok) {
      throw new Error(`Failed to fetch profile: ${data}`);
    }

    return { success: true, data };
  } catch (error) {
    console.error('Error fetching profile:', error);

    return { 
      success: false, 
      //@ts-ignore
      code: code1,
      error: error instanceof Error ? error.message : 'An unknown error occurred' 
    };
  }
};


export async function getAdminUsers(token: any): Promise<GetProfilesResponse> {
  try {
    const response = await fetch(`${ip}/admin/users`, {
      method: 'GET',
      headers: {
        "Content-Type": "application/json",
        "token": token
      },
    });

    console.log("Users Status Code: ", response.status);

    const data = await response.json();
    // console.log("Users: ", data);

    if (!response.ok) {
      throw new Error(`Failed to fetch users: ${response}.`);
    }

    //@ts-ignore
    return data;
  } catch (error) {
    console.error('Error fetching users:', error);

    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'An unknown error occurred' 
    };
  }
};