const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("access_token"); 
  if (!token) {
    return <div className="kanbanx-bg-light min-w-screen min-h-[calc(100vh-56px)] kanbanx-text-dark flex items-center justify-center">
  <span>Page Not Found</span>
</div>;
  }
  return children;
};

export default ProtectedRoute;