
function PlantillaContenidoDashboard({ titulo, children }) {

    return (
        <div>
            <h1 className="text-white m-0 mb-5">{titulo}</h1>
            <div>
                {children}
            </div>
        </div>
    );
}

export default PlantillaContenidoDashboard;