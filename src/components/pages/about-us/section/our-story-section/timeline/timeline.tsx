import React from 'react';

interface Props {
  children: React.ReactNode;
}

const Timeline = ({ children }: Props): React.JSX.Element => {
  return <div className="w-full grid grid-cols-2">{children}</div>;
};

export default Timeline;
