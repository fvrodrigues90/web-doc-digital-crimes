import {createContext,useContext} from 'react';

export const ConditionedEffects = createContext<Record<string,string>>({});
export const useConditionedEffects = () => useContext(ConditionedEffects);
