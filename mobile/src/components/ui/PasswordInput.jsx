import React, { forwardRef, useState } from 'react';
import { Input } from './Input';

export const PasswordInput = forwardRef(function PasswordInput(
  { startIcon = 'lock-outline', ...props },
  ref
) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      ref={ref}
      startIcon={startIcon}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      endIcon={visible ? 'visibility-off' : 'visibility'}
      onEndIconPress={() => setVisible((prev) => !prev)}
      {...props}
    />
  );
});

export default PasswordInput;
