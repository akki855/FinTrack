import Navbar from './Navbar';
import SideMenu from './SideMenu';

const DashboardLayout = ({activeMenu, children}) => {
  return (
    <div className="">
        <Navbar activeMenu={activeMenu} />

        <div className="flex">
            <div className="hidden min-[1081px]:block">
                <SideMenu activeMenu={activeMenu} />
            </div>

            <div className="flex-1 min-w-0 mx-3 sm:mx-5">{children}</div>
        </div>
    </div>
  );
}

export default DashboardLayout;
